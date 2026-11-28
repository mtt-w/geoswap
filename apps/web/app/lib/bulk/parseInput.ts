import { getCoord } from '@turf/invariant'
import Papa from 'papaparse'

import { TXT_COORDINATE_COLUMN } from './constants'
import {
  BulkError,
  type CsvCoordinateMapping,
  type InputRow,
  type ParsedInput
} from './types'

export interface ParseInputOptions {
  fileType: 'csv' | 'geojson' | 'txt'
  /** Required for CSV; ignored for GeoJSON, where geometry is the coordinate. */
  csvMapping?: CsvCoordinateMapping
}

const decimalNumberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i

const mappedNumber = (
  record: Record<string, string>,
  column: string,
  label: 'Latitude' | 'Longitude' | 'Altitude'
): number | string | undefined => {
  const raw = (record[column] ?? '').trim()

  if (!raw && label === 'Altitude') {
    return undefined
  }

  if (!raw || !decimalNumberPattern.test(raw)) {
    return `${label} column "${column}" must contain a decimal number.`
  }

  const value = Number(raw)

  if (!Number.isFinite(value)) {
    return `${label} column "${column}" must contain a finite decimal number.`
  }

  if (label === 'Latitude' && (value < -90 || value > 90)) {
    return `Latitude ${value} is outside the valid range of -90 to 90.`
  }

  if (label === 'Longitude' && (value < -180 || value > 180)) {
    return `Longitude ${value} is outside the valid range of -180 to 180.`
  }

  return value
}

/** A parsed CSV before any coordinate mapping is applied. */
export interface CsvTable {
  headers: string[]
  records: Record<string, string>[]
}

/**
 * Input read once per file. CSV keeps its raw records so a mapping change only
 * re-maps records; TXT and GeoJSON have no mapping and are parsed in full.
 */
export type InputTable =
  | ({ fileType: 'csv' } & CsvTable)
  | { fileType: 'txt' | 'geojson'; input: ParsedInput }

function readCsv(text: string): CsvTable {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    // Empty string keeps papaparse's delimiter auto-detection on.
    delimiter: '',
    transformHeader: (header) => header.trim()
  })

  // A single-column CSV can legitimately have no detectable delimiter. Other
  // parse errors indicate partial or misaligned data that must not be exported.
  const parseError = parsed.errors.find(
    (error) => error.code !== 'UndetectableDelimiter'
  )

  if (parseError) {
    // FieldMismatch indexes parsed data rows; quote-error indexes also count
    // the header, so only report a data-row number for field-count errors.
    const row =
      parseError.type === 'FieldMismatch' && typeof parseError.row === 'number'
        ? parseError.row + 1
        : undefined

    throw new BulkError(
      'invalid_csv',
      row === undefined
        ? `Malformed CSV: ${parseError.message}`
        : `CSV data row ${row}: ${parseError.message}`,
      422,
      row === undefined ? {} : { row }
    )
  }

  return { headers: parsed.meta.fields ?? [], records: parsed.data }
}

function mapCsv(
  { headers, records }: CsvTable,
  mapping: CsvCoordinateMapping
): ParsedInput {
  const mappedColumns =
    mapping.type === 'single'
      ? [mapping.coordinateColumn]
      : [
          mapping.latitudeColumn,
          mapping.longitudeColumn,
          ...(mapping.altitudeColumn ? [mapping.altitudeColumn] : [])
        ]
  const missingColumns = mappedColumns.filter(
    (column) => !headers.includes(column)
  )

  if (missingColumns.length > 0) {
    throw new BulkError(
      'column_not_found',
      `No column named "${missingColumns[0]}" in the uploaded file.`,
      422,
      { column: missingColumns[0], headers }
    )
  }

  const rows: InputRow[] = records.map((record) => {
    const original = Object.fromEntries(
      headers.map((header) => [header, record[header] ?? ''])
    )

    if (mapping.type === 'single') {
      return {
        original,
        coordinate: (record[mapping.coordinateColumn] ?? '').trim()
      }
    }

    const latitude = mappedNumber(record, mapping.latitudeColumn, 'Latitude')
    const longitude = mappedNumber(record, mapping.longitudeColumn, 'Longitude')
    const altitude = mapping.altitudeColumn
      ? mappedNumber(record, mapping.altitudeColumn, 'Altitude')
      : undefined
    const inputError = [latitude, longitude, altitude].find(
      (value): value is string => typeof value === 'string'
    )

    if (inputError) {
      return {
        original,
        coordinate: '',
        inputError,
        fixedInterpretation: 'n/a'
      }
    }

    return {
      original,
      coordinate: JSON.stringify({
        type: 'Point',
        coordinates: [
          longitude,
          latitude,
          ...(altitude === undefined ? [] : [altitude])
        ]
      }),
      fixedInterpretation: 'n/a'
    }
  })

  if (rows.length === 0) {
    throw new BulkError(
      'empty_file',
      'The uploaded file has no data rows.',
      422
    )
  }

  return { headers, rows }
}

/**
 * Parse a plain-text list with one coordinate per line and no header row.
 * Lines are not split on delimiters: "40.7128, -74.0060" is one coordinate.
 */
function parseTxt(text: string): ParsedInput {
  const rows: InputRow[] = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => ({
      original: { [TXT_COORDINATE_COLUMN]: line },
      coordinate: line
    }))

  if (rows.length === 0) {
    throw new BulkError(
      'empty_file',
      'The uploaded file has no coordinates.',
      422
    )
  }

  return { headers: [TXT_COORDINATE_COLUMN], rows }
}

function parseGeoJson(text: string): ParsedInput {
  let collection: unknown

  try {
    collection = JSON.parse(text)
  } catch {
    throw new BulkError('invalid_geojson', 'The file is not valid JSON.', 422)
  }

  const features =
    typeof collection === 'object' &&
    collection !== null &&
    (collection as { type?: unknown }).type === 'FeatureCollection' &&
    Array.isArray((collection as { features?: unknown }).features)
      ? (collection as { features: unknown[] }).features
      : null

  if (!features) {
    throw new BulkError(
      'invalid_geojson',
      'Expected a GeoJSON FeatureCollection.',
      422
    )
  }

  if (features.length === 0) {
    throw new BulkError(
      'empty_file',
      'The FeatureCollection has no features.',
      422
    )
  }

  const headers: string[] = []
  const headerSet = new Set<string>()
  const rows: InputRow[] = features.map((feature, index) => {
    if (
      typeof feature !== 'object' ||
      feature === null ||
      Array.isArray(feature) ||
      (feature as { type?: unknown }).type !== 'Feature'
    ) {
      throw new BulkError(
        'invalid_geojson',
        `Feature ${index + 1} is not a valid GeoJSON Feature.`,
        422
      )
    }

    let coordinates: number[]

    try {
      coordinates = getCoord(feature as never)
    } catch {
      throw new BulkError(
        'invalid_geojson',
        `Feature ${index + 1} has no usable point geometry.`,
        422
      )
    }

    const rawProperties = (feature as { properties?: unknown }).properties

    if (
      rawProperties !== undefined &&
      rawProperties !== null &&
      (typeof rawProperties !== 'object' || Array.isArray(rawProperties))
    ) {
      throw new BulkError(
        'invalid_geojson',
        `Feature ${index + 1} has invalid properties.`,
        422
      )
    }

    const properties = (rawProperties ?? {}) as Record<string, unknown>
    const original = Object.fromEntries(Object.entries(properties))

    for (const key of Object.keys(properties)) {
      if (!headerSet.has(key)) {
        headerSet.add(key)
        headers.push(key)
      }
    }

    const [lng, lat] = coordinates

    // Keep the coordinate as GeoJSON so parseUniversal knows its standardized
    // X,Y order. Converting it to a bare numeric pair would reintroduce order
    // ambiguity whenever both values happen to be valid latitudes.
    return {
      original,
      coordinate: JSON.stringify({
        type: 'Point',
        coordinates: [lng, lat, ...coordinates.slice(2)]
      }),
      fixedInterpretation: 'xy'
    }
  })

  return { headers, rows }
}

const missingCsvMapping = () =>
  new BulkError(
    'column_not_found',
    'No CSV coordinate mapping was selected.',
    422
  )

/** Reads and validates a whole file; request-level errors throw BulkError. */
export function readInputTable(
  text: string,
  fileType: ParseInputOptions['fileType']
): InputTable {
  if (fileType === 'csv') return { fileType, ...readCsv(text) }

  return {
    fileType,
    input: fileType === 'geojson' ? parseGeoJson(text) : parseTxt(text)
  }
}

/** The table's first `limit` records, for a bounded sample of the input. */
export function sliceInputTable(table: InputTable, limit: number): InputTable {
  if (table.fileType === 'csv') {
    return { ...table, records: table.records.slice(0, limit) }
  }

  return {
    ...table,
    input: { ...table.input, rows: table.input.rows.slice(0, limit) }
  }
}

export const inputTableRecordCount = (table: InputTable) =>
  table.fileType === 'csv' ? table.records.length : table.input.rows.length

/** Applies the CSV coordinate mapping; TXT and GeoJSON pass through. */
export function mapInputTable(
  table: InputTable,
  csvMapping?: CsvCoordinateMapping
): ParsedInput {
  if (table.fileType !== 'csv') return table.input
  if (!csvMapping) throw missingCsvMapping()

  return mapCsv(table, csvMapping)
}

export function parseInput(
  text: string,
  options: ParseInputOptions
): ParsedInput {
  // Checked before reading, as before, so a missing mapping wins over a
  // malformed CSV.
  if (options.fileType === 'csv' && !options.csvMapping) {
    throw missingCsvMapping()
  }

  return mapInputTable(
    readInputTable(text, options.fileType),
    options.csvMapping
  )
}
