import { featureCollection, point } from '@turf/helpers'
import type { FeatureCollection, Point } from 'geojson'
import Papa from 'papaparse'

import { formatNumberPrecision } from '../formatNumber'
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
    ...(includeDecimalColumns ? ['latitude', 'longitude', 'altitude'] : []),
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

/**
 * The CSV header row, in order, and the generated names it uses. The altitude
 * column is only there when a converted coordinate has an altitude.
 */
export function csvColumns(
  headers: string[],
  formats: string[],
  includeAltitude = false
) {
  const formatColumns = formatColumnsFor(formats)
  const names = generatedColumnNames(headers, formatColumns, true)
  const columns = [
    ...headers,
    names.latitude,
    names.longitude,
    ...(includeAltitude ? [names.altitude] : []),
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
  const includeAltitude = rows.some(
    (row) => row.decimal?.altitude !== undefined
  )
  const { columns, formatColumns, names } = csvColumns(
    headers,
    formats,
    includeAltitude
  )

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
    if (includeAltitude) {
      record[names.altitude] =
        row.decimal?.altitude === undefined ? '' : String(row.decimal.altitude)
    }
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

/**
 * The GeoJSON download: one point feature per row with a coordinate. A row
 * that failed to convert has no geometry to give, so it is left out; the CSV
 * download keeps it, with its error.
 */
export function toGeoJson(
  rows: OutputRow[],
  headers: string[],
  formats: string[]
): FeatureCollection<Point> {
  const formatColumns = formatColumnsFor(formats)
  const names = generatedColumnNames(headers, formatColumns)

  return featureCollection(
    rows.flatMap((row) => {
      if (!row.decimal) return []

      const properties: Record<string, unknown> = { ...row.original }

      properties[names.interpretation] = row.interpretation
      properties[names.status] = row.status
      properties[names.error] = row.error

      for (const { key } of formatColumns) {
        properties[names[key]] = row.formats[key] ?? ''
      }

      const { lat, lng, altitude } = row.decimal

      return [
        point(
          altitude === undefined ? [lng, lat] : [lng, lat, altitude],
          properties
        )
      ]
    })
  )
}
