import { formatNumberPrecision } from '@geoswap/core'
import { point } from '@turf/helpers'
import type { Feature, FeatureCollection, Point } from 'geojson'
import Papa from 'papaparse'

import { formatColumnsFor, type FormatColumn } from './constants'
import type { OutputRow } from './types'

/** Suffixes a generated column name that would shadow a user's own column. */
export function uniqueColumnName(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base

  let suffix = 1
  while (taken.includes(`${base}_${suffix}`)) suffix++

  return `${base}_${suffix}`
}

/** Generated column/property names, keyed by base name or format key. */
export function generatedColumnNames(
  headers: string[],
  formatColumns: FormatColumn[],
  includeDecimalColumns = false
) {
  const taken = [...headers]
  const names: Record<string, string> = {}
  const generatedColumns = [
    ...(includeDecimalColumns ? ['latitude', 'longitude'] : []),
    'interpretation',
    'status',
    'error'
  ]

  for (const base of generatedColumns) {
    const name = uniqueColumnName(base, taken)
    names[base] = name
    taken.push(name)
  }

  for (const formatColumn of formatColumns) {
    const name = uniqueColumnName(formatColumn.label, taken)
    names[formatColumn.key] = name
    taken.push(name)
  }

  return names
}

/** The CSV header row, in order, and the generated names it uses. */
export function csvColumns(headers: string[], formats: string[]) {
  const formatColumns = formatColumnsFor(formats)
  const names = generatedColumnNames(headers, formatColumns, true)
  const columns = [
    ...headers,
    names.latitude,
    names.longitude,
    names.interpretation,
    names.status,
    names.error,
    ...formatColumns.map(({ key }) => names[key])
  ]

  return { columns, formatColumns, names }
}

export function toCsv(
  rows: OutputRow[],
  headers: string[],
  formats: string[],
  options: {
    decimalPrecision?: number
    padDecimals?: boolean
  } = {}
): string {
  const { decimalPrecision = 6, padDecimals = false } = options
  const { columns, formatColumns, names } = csvColumns(headers, formats)

  const records = rows.map((row) => {
    const record: Record<string, unknown> = {}

    for (const header of headers) {
      const value = row.original[header]

      record[header] =
        value === undefined || value === null
          ? ''
          : typeof value === 'object'
            ? JSON.stringify(value)
            : value
    }

    record[names.latitude] = row.decimal
      ? formatNumberPrecision(row.decimal.lat, decimalPrecision, padDecimals)
      : ''
    record[names.longitude] = row.decimal
      ? formatNumberPrecision(row.decimal.lng, decimalPrecision, padDecimals)
      : ''
    record[names.interpretation] = row.interpretation
    record[names.status] = row.status
    record[names.error] = row.error

    for (const { key } of formatColumns) {
      record[names[key]] = row.formats[key] ?? ''
    }

    return record
  })

  return Papa.unparse({ fields: columns, data: records }, { newline: '\n' })
}

export function toGeoJson(
  rows: OutputRow[],
  headers: string[],
  formats: string[]
): FeatureCollection<Point | null> {
  const formatColumns = formatColumnsFor(formats)
  const names = generatedColumnNames(headers, formatColumns)

  const features = rows.map((row) => {
    const properties: Record<string, unknown> = { ...row.original }

    properties[names.interpretation] = row.interpretation
    properties[names.status] = row.status
    properties[names.error] = row.error

    for (const { key } of formatColumns) {
      properties[names[key]] = row.formats[key] ?? ''
    }

    if (!row.decimal) {
      // Keep failed rows in the output rather than silently dropping them.
      return {
        type: 'Feature',
        geometry: null,
        properties
      } as Feature<Point | null>
    }

    const { lat, lng, altitude } = row.decimal

    return point(
      altitude === undefined ? [lng, lat] : [lng, lat, altitude],
      properties
    ) as Feature<Point | null>
  })

  // Built directly rather than via turf's featureCollection(): that helper
  // types geometry as non-nullable, but our failed rows legitimately carry a
  // null geometry (see the branch above). The explicit return type below
  // gives this object literal the contextual typing it needs, with no cast.
  return { type: 'FeatureCollection', features }
}
