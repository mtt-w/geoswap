import { getCoord } from '@turf/invariant'
import Papa from 'papaparse'

import { BulkError, type InputRow, type ParsedInput } from './types'

export interface ParseInputOptions {
  fileType: 'csv' | 'geojson'
  /** Required for CSV; ignored for GeoJSON, where geometry is the coordinate. */
  coordinateColumn?: string
}

function parseCsv(text: string, coordinateColumn: string): ParsedInput {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    // Empty string keeps papaparse's delimiter auto-detection on.
    delimiter: '',
    transformHeader: (header) => header.trim()
  })

  const headers = parsed.meta.fields ?? []

  if (!headers.includes(coordinateColumn)) {
    throw new BulkError(
      'column_not_found',
      `No column named "${coordinateColumn}" in the uploaded file.`,
      422,
      { column: coordinateColumn, headers }
    )
  }

  const rows: InputRow[] = parsed.data.map((record) => ({
    original: Object.fromEntries(
      headers.map((header) => [header, record[header] ?? ''])
    ),
    coordinate: (record[coordinateColumn] ?? '').trim()
  }))

  if (rows.length === 0) {
    throw new BulkError(
      'empty_file',
      'The uploaded file has no data rows.',
      422
    )
  }

  return { headers, rows }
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
    Array.isArray((collection as { features?: unknown }).features)
      ? ((collection as { features: unknown[] }).features as Record<
          string,
          unknown
        >[])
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
  const rows: InputRow[] = features.map((feature, index) => {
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

    const properties = (feature.properties ?? {}) as Record<string, unknown>
    const original: Record<string, string> = {}

    for (const [key, value] of Object.entries(properties)) {
      if (!headers.includes(key)) headers.push(key)
      original[key] = value === null || value === undefined ? '' : String(value)
    }

    const [lng, lat] = coordinates

    return { original, coordinate: `${lat}, ${lng}` }
  })

  // Features may carry different property sets; backfill so every row has every column.
  for (const row of rows) {
    for (const header of headers) {
      row.original[header] ??= ''
    }
  }

  return { headers, rows }
}

export function parseInput(
  text: string,
  options: ParseInputOptions
): ParsedInput {
  if (options.fileType === 'geojson') {
    return parseGeoJson(text)
  }

  if (!options.coordinateColumn) {
    throw new BulkError(
      'column_not_found',
      'No coordinate column was selected.',
      422
    )
  }

  return parseCsv(text, options.coordinateColumn)
}
