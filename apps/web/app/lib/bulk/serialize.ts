import { point } from '@turf/helpers'
import type { Feature, FeatureCollection, Point } from 'geojson'
import Papa from 'papaparse'

import type { OutputRow } from './types'

/** Suffixes a generated column name that would shadow a user's own column. */
export function uniqueColumnName(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base

  let suffix = 1
  while (taken.includes(`${base}_${suffix}`)) suffix++

  return `${base}_${suffix}`
}

function generatedColumnNames(headers: string[], formats: string[]) {
  const taken = [...headers]
  const names: Record<string, string> = {}

  for (const base of ['interpretation', 'status', 'error', ...formats]) {
    const name = uniqueColumnName(base, taken)
    names[base] = name
    taken.push(name)
  }

  return names
}

export function toCsv(
  rows: OutputRow[],
  headers: string[],
  formats: string[]
): string {
  const names = generatedColumnNames(headers, formats)
  const columns = [
    ...headers,
    names.interpretation,
    names.status,
    names.error,
    ...formats.map((format) => names[format])
  ]

  const records = rows.map((row) => {
    const record: Record<string, string> = {}

    for (const header of headers) record[header] = row.original[header] ?? ''

    record[names.interpretation] = row.interpretation
    record[names.status] = row.status
    record[names.error] = row.error

    for (const format of formats) {
      record[names[format]] = row.formats[format] ?? ''
    }

    return record
  })

  return Papa.unparse(records, { columns, newline: '\n' })
}

export function toGeoJson(
  rows: OutputRow[],
  formats: string[]
): FeatureCollection<Point | null> {
  // Derive headers from the first row's original keys to compute safe column names.
  const headers = rows.length > 0 ? Object.keys(rows[0].original) : []
  const names = generatedColumnNames(headers, formats)

  const features = rows.map((row) => {
    const properties: Record<string, string> = {}

    // Add original properties with their original names.
    for (const header of headers) {
      properties[header] = row.original[header] ?? ''
    }

    // Add generated properties with collision-safe names.
    properties[names.interpretation] = row.interpretation
    properties[names.status] = row.status
    properties[names.error] = row.error

    for (const format of formats) {
      properties[names[format]] = row.formats[format] ?? ''
    }

    if (!row.decimal) {
      // Keep failed rows in the output rather than silently dropping them.
      return {
        type: 'Feature',
        geometry: null,
        properties
      } as Feature<Point | null>
    }

    return point(
      [row.decimal.lng, row.decimal.lat],
      properties
    ) as Feature<Point | null>
  })

  // Built directly rather than via turf's featureCollection(): that helper
  // types geometry as non-nullable, but our failed rows legitimately carry a
  // null geometry (see the branch above). The explicit return type below
  // gives this object literal the contextual typing it needs, with no cast.
  return { type: 'FeatureCollection', features }
}
