import Papa from 'papaparse'

import { MAX_FILE_BYTES } from './constants'
import { bulkMapPoints, type BulkMapPoints } from './mapPoints'
import { validateBulkOptions, type BulkOptions } from './options'
import {
  inputTableRecordCount,
  mapInputTable,
  readInputTable,
  sliceInputTable,
  type InputTable,
  type ParseInputOptions
} from './parseInput'
import {
  assertWithinRowCap,
  bulkCsv,
  bulkGeoJson,
  convertBulkRows,
  exportedBulkRows,
  formatBulkDecimal
} from './pipeline'
import {
  BulkError,
  type BulkCsvRowEntry,
  type BulkFeatureEntry,
  type BulkOmittedErrorEntry,
  type BulkProblem,
  type ParsedInput
} from './types'

/** The preview converts the first records of the file and no more. */
export const SAMPLE_INPUT_LIMIT = 10

type InputFileType = ParseInputOptions['fileType']

/**
 * The input read once per file. Only the first SAMPLE_INPUT_LIMIT records are
 * retained, so nothing downstream can re-parse or convert the whole dataset.
 */
export type BulkSampleSource =
  | {
      status: 'ready'
      fileType: InputFileType
      /** Source headers, as the route derives them from the whole file. */
      headers: string[]
      /** Input records in the whole file; the route's row cap counts these. */
      inputCount: number
      table: InputTable
    }
  | { status: 'error'; problem: BulkProblem }

export type BulkCsvPreviewEntry = BulkCsvRowEntry | BulkOmittedErrorEntry
export type BulkGeoJsonPreviewEntry = BulkFeatureEntry | BulkOmittedErrorEntry

export interface BulkSamplePreviewResult {
  status: 'ready'
  inputCount: number
  sampledInputCount: number
  /** Rows the sampled records contribute to the export. */
  exportedRowCount: number
  omittedErrorCount: number
  /** Exported rows and preview-only omissions, in source order. */
  csv: { columns: string[]; entries: BulkCsvPreviewEntry[] }
  geojson: { entries: BulkGeoJsonPreviewEntry[] }
  map: BulkMapPoints
  /** The mapped sample input; stable while the CSV mapping is unchanged. */
  sample: ParsedInput
}

export type BulkSamplePreview =
  | BulkSamplePreviewResult
  | { status: 'error'; problem: BulkProblem }

export const toBulkProblem = (error: unknown): BulkProblem =>
  error instanceof BulkError
    ? { code: error.code, message: error.message, detail: error.detail }
    : {
        code: 'conversion_failed',
        message: 'Could not convert this file.',
        detail: {}
      }

const fileTooLarge = (): BulkProblem => ({
  code: 'file_too_large',
  message: 'Files are limited to 10MB.',
  detail: {}
})

/** Parses the whole file once and keeps only the sampled records. */
export function bulkSampleSourceFromText(
  text: string,
  fileType: InputFileType
): BulkSampleSource {
  try {
    const table = readInputTable(text, fileType)

    return {
      status: 'ready',
      fileType,
      headers: table.fileType === 'csv' ? table.headers : table.input.headers,
      inputCount: inputTableRecordCount(table),
      table: sliceInputTable(table, SAMPLE_INPUT_LIMIT)
    }
  } catch (error) {
    return { status: 'error', problem: toBulkProblem(error) }
  }
}

/** Reads the browser-held file once. Call again only for a new file. */
export async function readBulkSampleSource(
  file: Blob,
  fileType: InputFileType
): Promise<BulkSampleSource> {
  if (file.size > MAX_FILE_BYTES) {
    return { status: 'error', problem: fileTooLarge() }
  }

  return bulkSampleSourceFromText(await file.text(), fileType)
}

// The CSV text round-trips through papaparse so preview cells are exactly the
// values a spreadsheet reading the download would see.
const csvCells = (csv: string): string[][] =>
  Papa.parse<string[]>(csv, { delimiter: ',', newline: '\n' }).data

const formattedFeature = (feature: unknown) => JSON.stringify(feature, null, 2)

/**
 * Converts the sampled input with the route's own pipeline. Exported rows come
 * from the same serializers as the download; rows the error-row policy drops
 * become preview-only omitted-error entries.
 */
export function previewBulkSample(
  sample: ParsedInput,
  inputCount: number,
  options: BulkOptions
): BulkSamplePreviewResult {
  const converted = convertBulkRows(sample, options)
  const exported = exportedBulkRows(converted, options)
  const exportedSet = new Set(exported)
  const sourceIndexes = new Map(
    sample.rows.map((row, index) => [row.original, index])
  )
  const [columns = [], ...cells] = csvCells(
    bulkCsv(exported, sample.headers, options)
  )
  const { features } = bulkGeoJson(exported, sample.headers, options)

  if (cells.length !== exported.length) {
    throw new BulkError(
      'conversion_failed',
      'Could not convert this file.',
      500
    )
  }

  const csvEntries: BulkCsvPreviewEntry[] = []
  const geoJsonEntries: BulkGeoJsonPreviewEntry[] = []
  let rowIndex = 0
  let featureIndex = 0

  for (const row of converted) {
    const sourceIndex = sourceIndexes.get(row.original) ?? 0

    if (!exportedSet.has(row)) {
      const omitted: BulkOmittedErrorEntry = {
        kind: 'omitted-error',
        sourceIndex,
        interpretation: row.interpretation,
        error: row.error,
        errorRows: options.errorRows
      }

      // The GeoJSON never holds error rows, so only the CSV explains them.
      csvEntries.push(omitted)
      continue
    }

    csvEntries.push({
      kind: 'row',
      rowIndex,
      sourceIndex,
      cells: cells[rowIndex]
    })
    if (row.decimal) {
      geoJsonEntries.push({
        kind: 'feature',
        rowIndex,
        sourceIndex,
        json: formattedFeature(features[featureIndex])
      })
      featureIndex++
    }
    rowIndex++
  }

  return {
    status: 'ready',
    inputCount,
    sampledInputCount: sample.rows.length,
    exportedRowCount: exported.length,
    omittedErrorCount: converted.length - exported.length,
    csv: { columns, entries: csvEntries },
    geojson: { entries: geoJsonEntries },
    map: bulkMapPoints(
      exported.map((row, index) => ({
        rowIndex: index,
        sourceIndex: sourceIndexes.get(row.original),
        interpretation: row.interpretation,
        position: row.decimal ? [row.decimal.lng, row.decimal.lat] : null,
        latitude: row.decimal
          ? formatBulkDecimal(row.decimal.lat, options)
          : '',
        longitude: row.decimal
          ? formatBulkDecimal(row.decimal.lng, options)
          : ''
      }))
    ),
    sample
  }
}

/**
 * Returns a previewer for one file. Mapping the sample is cached by CSV
 * mapping, so other option changes only reconvert the sampled records.
 * Problems surface in the route's order: file size, options, file contents,
 * mapping, then the row cap.
 */
export function createBulkSamplePreviewer(source: BulkSampleSource) {
  let cached:
    | { key: string; sample: ParsedInput }
    | { key: string; problem: BulkProblem }
    | undefined

  return (options: BulkOptions): BulkSamplePreview => {
    if (source.status === 'error' && source.problem.code === 'file_too_large') {
      return source
    }

    let validated: BulkOptions

    try {
      validated = validateBulkOptions(options)
    } catch (error) {
      return { status: 'error', problem: toBulkProblem(error) }
    }

    if (source.status === 'error') return source

    const key = JSON.stringify(validated.csvMapping ?? null)

    if (cached?.key !== key) {
      try {
        cached = {
          key,
          sample: mapInputTable(source.table, validated.csvMapping)
        }
      } catch (error) {
        cached = { key, problem: toBulkProblem(error) }
      }
    }

    if ('problem' in cached) {
      return { status: 'error', problem: cached.problem }
    }

    try {
      assertWithinRowCap(source.inputCount)

      return previewBulkSample(cached.sample, source.inputCount, validated)
    } catch (error) {
      return { status: 'error', problem: toBulkProblem(error) }
    }
  }
}
