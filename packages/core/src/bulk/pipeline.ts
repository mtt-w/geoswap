import type { FeatureCollection, Point } from 'geojson'

import { formatNumberPrecision } from '../formatNumber'
import { basicPrecisionPresets, type BasicPrecisionLevel } from '../precision'
import { ROW_CAP, type ErrorRowMode } from './constants'
import { convertRows } from './convertRows'
import { filterErrorRows } from './filterErrorRows'
import { validateBulkOptions, type BulkOptions } from './options'
import { parseInput } from './parseInput'
import { toCsv, toGeoJson } from './serialize'
import {
  BulkError,
  type CsvCoordinateMapping,
  type OrderMode,
  type OutputRow,
  type ParsedInput
} from './types'

/**
 * The conversion and serialization steps shared across the bulk pipeline.
 */

export function assertWithinRowCap(
  rowCount: number,
  cap: number = ROW_CAP
): void {
  if (rowCount > cap) {
    throw new BulkError(
      'row_cap_exceeded',
      `This file has ${rowCount.toLocaleString()} rows; the limit is ${cap.toLocaleString()}.`,
      413,
      { cap, rows: rowCount }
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
    padDecimals: options.padDecimals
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

export interface ConvertBulkInput {
  fileType: BulkOptions['fileType']
  csvMapping?: CsvCoordinateMapping
  formats: string[]
  order?: OrderMode
  precision?: BasicPrecisionLevel
  padDecimals?: boolean
  errorRows?: ErrorRowMode
}

export interface ConvertBulkConfig {
  rowCap?: number | null
}

export interface ConvertBulkResult {
  headers: string[]
  rows: OutputRow[]
  options: BulkOptions
  toCsv: () => string
  toGeoJson: () => FeatureCollection<Point>
}

/**
 * Parses CSV, TXT, or GeoJSON text, converts every coordinate row, applies the
 * error-row policy, and exposes CSV / GeoJSON serializers over the result.
 */
export function convertBulk(
  text: string,
  inputOptions: ConvertBulkInput,
  config: ConvertBulkConfig = {}
): ConvertBulkResult {
  const options = validateBulkOptions({
    order: 'yx',
    precision: 'medium',
    padDecimals: false,
    errorRows: 'all',
    ...inputOptions
  })
  const parsed = parseInput(text, {
    fileType: options.fileType,
    csvMapping: options.csvMapping
  })

  if (typeof config.rowCap === 'number' && Number.isFinite(config.rowCap)) {
    assertWithinRowCap(parsed.rows.length, config.rowCap)
  }

  const rows = exportedBulkRows(convertBulkRows(parsed, options), options)

  return {
    headers: parsed.headers,
    rows,
    options,
    toCsv: () => bulkCsv(rows, parsed.headers, options),
    toGeoJson: () => bulkGeoJson(rows, parsed.headers, options)
  }
}
