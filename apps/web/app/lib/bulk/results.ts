import type { Point } from 'geojson'
import Papa from 'papaparse'

import { formatColumnsFor } from './constants'
import { bulkMapPoints, type BulkMapPoints } from './mapPoints'
import type { BulkOptions } from './options'
import { formatBulkDecimal } from './pipeline'
import { csvColumns, generatedColumnNames } from './serialize'
import {
  BulkError,
  type BulkCsvRowEntry,
  type BulkFeatureEntry,
  type Interpretation
} from './types'

export const BULK_PAGE_SIZE = 50

/** A feature as the GeoJSON download contains it. */
export interface BulkExportFeature {
  type: 'Feature'
  geometry: Point | null
  properties: Record<string, unknown>
}

/** Response bodies from /api/convert/bulk for one full conversion. */
export interface BulkFullResponses {
  csv?: string
  geojson?: string
}

export interface BulkFullResults {
  /** Exported rows; the CSV holds every one, GeoJSON only those with a point. */
  rowCount: number
  csv?: { columns: string[]; rows: string[][] }
  /**
   * The GeoJSON features, and each exported row's feature index: undefined
   * for an error row, which has no feature.
   */
  geojson?: {
    featureIndexes: (number | undefined)[]
    features: BulkExportFeature[]
  }
  /**
   * Source input record per exported row. Known whenever every input keeps at
   * least one row ('all' and 'failed-inputs'); undefined for 'none', where
   * inputs with only errors leave no trace in the export.
   */
  sourceIndexes: (number | undefined)[]
  map: BulkMapPoints
}

export interface BulkPageWindow {
  /** Zero-based page, clamped to the available pages. */
  pageIndex: number
  pageCount: number
  /** Inclusive start and exclusive end exported row indexes. */
  start: number
  end: number
}

interface ExportRowFacts {
  interpretation: Interpretation
  /** Identity of the row's original columns, for grouping interpretations. */
  originalKey: string
}

interface ExportRow extends ExportRowFacts {
  /** [lng, lat], or null for an error row. */
  position: [number, number] | null
  latitude: string
  longitude: string
}

const interpretations = new Set<string>(['yx', 'xy', 'n/a'])

const resultMismatch = (message: string) =>
  new BulkError(
    'result_mismatch',
    `The conversion results could not be read: ${message}`,
    502
  )

const toInterpretation = (value: unknown): Interpretation => {
  if (typeof value !== 'string' || !interpretations.has(value)) {
    throw resultMismatch('unexpected interpretation value.')
  }

  return value as Interpretation
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isPoint = (value: unknown): value is Point =>
  isRecord(value) &&
  value.type === 'Point' &&
  Array.isArray(value.coordinates) &&
  value.coordinates.length >= 2 &&
  value.coordinates.every((coordinate) => typeof coordinate === 'number')

function readCsvResponse(csv: string, headers: string[], options: BulkOptions) {
  const parsed = Papa.parse<string[]>(csv, { delimiter: ',', newline: '\n' })
  const [columns = [], ...rows] = parsed.data
  // The altitude column is there only when a coordinate had an altitude.
  const withoutAltitude = csvColumns(headers, options.formats)
  const { columns: expected, names } =
    columns.length > withoutAltitude.columns.length
      ? csvColumns(headers, options.formats, true)
      : withoutAltitude

  if (
    parsed.errors.length > 0 ||
    columns.length !== expected.length ||
    columns.some((column, index) => column !== expected[index]) ||
    rows.some((row) => row.length !== expected.length)
  ) {
    throw resultMismatch('the CSV columns do not match these options.')
  }

  return {
    columns,
    rows,
    latitudeIndex: expected.indexOf(names.latitude),
    longitudeIndex: expected.indexOf(names.longitude),
    interpretationIndex: expected.indexOf(names.interpretation)
  }
}

function readGeoJsonResponse(geojson: string): BulkExportFeature[] {
  let collection: unknown

  try {
    collection = JSON.parse(geojson)
  } catch {
    throw resultMismatch('the GeoJSON is not valid JSON.')
  }

  if (
    !isRecord(collection) ||
    collection.type !== 'FeatureCollection' ||
    !Array.isArray(collection.features)
  ) {
    throw resultMismatch('expected a GeoJSON FeatureCollection.')
  }

  for (const feature of collection.features) {
    if (
      !isRecord(feature) ||
      feature.type !== 'Feature' ||
      !isRecord(feature.properties) ||
      (feature.geometry !== null && !isPoint(feature.geometry))
    ) {
      throw resultMismatch('a GeoJSON feature is not a Point feature.')
    }
  }

  return collection.features as BulkExportFeature[]
}

/**
 * Recovers each exported row's source input without changing the export.
 * convertRows emits an input's rows contiguously, Y,X before X,Y. Identical
 * originals convert identically, so a Y,X row followed by an X,Y row with the
 * same originals is always one input; every other row starts a new input.
 * That ordinal equals the source index only when no input is dropped.
 */
export function sourceIndexesFor(
  rows: ExportRowFacts[],
  errorRows: BulkOptions['errorRows']
): (number | undefined)[] {
  if (errorRows === 'none') return rows.map(() => undefined)

  let sourceIndex = -1

  return rows.map((row, index) => {
    const previous = rows[index - 1]
    const sameInput =
      previous?.interpretation === 'yx' &&
      row.interpretation === 'xy' &&
      previous.originalKey === row.originalKey

    if (!sameInput) sourceIndex++

    return sourceIndex
  })
}

type CsvResponse = ReturnType<typeof readCsvResponse>

const csvRow = (
  cells: string[],
  csv: CsvResponse,
  headers: string[]
): ExportRow => {
  const latitude = cells[csv.latitudeIndex]
  const longitude = cells[csv.longitudeIndex]

  return {
    interpretation: toInterpretation(cells[csv.interpretationIndex]),
    originalKey: JSON.stringify(cells.slice(0, headers.length)),
    position:
      latitude && longitude ? [Number(longitude), Number(latitude)] : null,
    latitude,
    longitude
  }
}

const featureRow = (
  { geometry, properties }: BulkExportFeature,
  interpretationProperty: string,
  headers: string[],
  options: BulkOptions
): ExportRow => {
  const position: [number, number] | null = geometry
    ? [geometry.coordinates[0], geometry.coordinates[1]]
    : null

  return {
    interpretation: toInterpretation(properties[interpretationProperty]),
    originalKey: JSON.stringify(
      headers.map((header) => properties[header] ?? null)
    ),
    position,
    // Formatted exactly as the CSV download's latitude/longitude columns.
    latitude: position ? formatBulkDecimal(position[1], options) : '',
    longitude: position ? formatBulkDecimal(position[0], options) : ''
  }
}

/**
 * Reads the real CSV and/or GeoJSON response bodies of a full conversion.
 * `headers` are the source headers (BulkSampleSource.headers) and `options`
 * the validated options the request was sent with. Throws a BulkError
 * ('result_mismatch') when the bodies do not have the expected shape.
 */
export function readBulkFullResults(
  responses: BulkFullResponses,
  { headers, options }: { headers: string[]; options: BulkOptions }
): BulkFullResults {
  if (responses.csv === undefined && responses.geojson === undefined) {
    throw resultMismatch('no CSV or GeoJSON results were returned.')
  }

  const csv =
    responses.csv === undefined
      ? undefined
      : readCsvResponse(responses.csv, headers, options)
  const features =
    responses.geojson === undefined
      ? undefined
      : readGeoJsonResponse(responses.geojson)

  const { interpretation: interpretationProperty } = generatedColumnNames(
    headers,
    formatColumnsFor(options.formats)
  )
  // Both downloads hold the same rows and yield the same points, because
  // conversion already rounds the decimal coordinate to the precision preset.
  const rows: ExportRow[] = csv
    ? csv.rows.map((cells) => csvRow(cells, csv, headers))
    : (features ?? []).map((feature) =>
        featureRow(feature, interpretationProperty, headers, options)
      )

  // Each row with a point has the next feature; error rows have none.
  let featureCount = 0
  const featureIndexes = rows.map((row) =>
    row.position ? featureCount++ : undefined
  )

  if (features && featureCount !== features.length) {
    throw resultMismatch('the CSV and GeoJSON row counts differ.')
  }

  if (
    csv &&
    features &&
    rows.some(
      (row, index) =>
        featureIndexes[index] !== undefined &&
        features[featureIndexes[index]].properties[interpretationProperty] !==
          row.interpretation
    )
  ) {
    throw resultMismatch('the CSV and GeoJSON rows differ.')
  }

  // GeoJSON alone holds no error rows, so an input whose readings all failed
  // leaves no trace there, and source records cannot be recovered.
  const sourceIndexes = sourceIndexesFor(rows, csv ? options.errorRows : 'none')

  return {
    rowCount: rows.length,
    ...(csv ? { csv: { columns: csv.columns, rows: csv.rows } } : {}),
    ...(features ? { geojson: { featureIndexes, features } } : {}),
    sourceIndexes,
    map: bulkMapPoints(
      rows.map((row, rowIndex) => ({
        rowIndex,
        sourceIndex: sourceIndexes[rowIndex],
        interpretation: row.interpretation,
        position: row.position,
        latitude: row.latitude,
        longitude: row.longitude
      }))
    )
  }
}

/** Clamps a page request to the rows available. */
export function bulkPageWindow(
  rowCount: number,
  pageIndex: number,
  pageSize = BULK_PAGE_SIZE
): BulkPageWindow {
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize))
  const clamped = Math.min(Math.max(0, Math.floor(pageIndex)), pageCount - 1)
  const start = clamped * pageSize

  return {
    pageIndex: clamped,
    pageCount,
    start,
    end: Math.min(rowCount, start + pageSize)
  }
}

/** The Data tab page an exported row lands on. */
export const bulkPageOfRow = (rowIndex: number, pageSize = BULK_PAGE_SIZE) =>
  Math.floor(rowIndex / pageSize)

const pageRowIndexes = ({ start, end }: BulkPageWindow) =>
  Array.from(
    { length: Math.max(0, end - start) },
    (_, offset) => start + offset
  )

/** CSV rows for one page only. */
export function bulkCsvPage(
  results: BulkFullResults,
  window: BulkPageWindow
): BulkCsvRowEntry[] {
  const { csv } = results

  if (!csv) return []

  return pageRowIndexes(window).map((rowIndex) => ({
    kind: 'row',
    rowIndex,
    sourceIndex: results.sourceIndexes[rowIndex],
    cells: csv.rows[rowIndex]
  }))
}

/**
 * GeoJSON features for one page of exported rows only; only these are
 * formatted. The page's error rows have no feature, so it may hold fewer.
 */
export function bulkGeoJsonPage(
  results: BulkFullResults,
  window: BulkPageWindow
): BulkFeatureEntry[] {
  const { geojson } = results

  if (!geojson) return []

  return pageRowIndexes(window).flatMap((rowIndex) => {
    const featureIndex = geojson.featureIndexes[rowIndex]

    return featureIndex === undefined
      ? []
      : [
          {
            kind: 'feature' as const,
            rowIndex,
            sourceIndex: results.sourceIndexes[rowIndex],
            json: JSON.stringify(geojson.features[featureIndex], null, 2)
          }
        ]
  })
}
