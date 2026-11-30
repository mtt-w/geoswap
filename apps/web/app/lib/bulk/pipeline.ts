import { basicPrecisionPresets, formatNumberPrecision } from '@geoswap/core'

import { ROW_CAP } from './constants'
import { convertRows } from './convertRows'
import { filterErrorRows } from './filterErrorRows'
import type { BulkOptions } from './options'
import { toCsv, toGeoJson } from './serialize'
import { BulkError, type OutputRow, type ParsedInput } from './types'

/**
 * The conversion and serialization steps shared by the bulk route and the
 * in-browser sample preview. Both call these functions with the same validated
 * BulkOptions, so the preview cannot drift from the downloaded files.
 */

export function assertWithinRowCap(rowCount: number): void {
  if (rowCount > ROW_CAP) {
    throw new BulkError(
      'row_cap_exceeded',
      `This file has ${rowCount.toLocaleString()} rows; the limit is ${ROW_CAP.toLocaleString()}.`,
      413,
      { cap: ROW_CAP, rows: rowCount }
    )
  }
}

/** Every attempted interpretation, before the error-row policy applies. */
export const convertBulkRows = (
  input: ParsedInput,
  options: BulkOptions
): OutputRow[] =>
  convertRows(input, {
    order: options.order,
    formats: options.formats,
    precision: options.precision,
    padDecimals: options.padDecimals,
    formatErrors: options.formatErrors
  })

/** The rows a download contains, after the error-row policy applies. */
export const exportedBulkRows = (
  rows: OutputRow[],
  options: BulkOptions
): OutputRow[] => filterErrorRows(rows, options.errorRows)

/** Formats a decimal degree exactly as the CSV latitude/longitude columns. */
export const formatBulkDecimal = (value: number, options: BulkOptions) =>
  formatNumberPrecision(
    value,
    basicPrecisionPresets[options.precision].decimal,
    options.padDecimals
  )

export const bulkCsv = (
  rows: OutputRow[],
  headers: string[],
  options: BulkOptions
): string =>
  toCsv(rows, headers, options.formats, {
    decimalPrecision: basicPrecisionPresets[options.precision].decimal,
    padDecimals: options.padDecimals
  })

export const bulkGeoJson = (
  rows: OutputRow[],
  headers: string[],
  options: BulkOptions
) => toGeoJson(rows, headers, options.formats)
