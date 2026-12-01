import type { AxisOrder } from '@geoswap/core'

import type { ErrorRowMode } from './constants'

export type OrderMode = AxisOrder | 'both'
export type OutputFormat = 'csv' | 'geojson'
export type RowStatus = 'ok' | 'error'
export type Interpretation = AxisOrder | 'n/a'

export type CsvCoordinateMapping =
  | {
      type: 'single'
      coordinateColumn: string
    }
  | {
      type: 'separate'
      latitudeColumn: string
      longitudeColumn: string
      altitudeColumn?: string
    }

export interface InputRow {
  /** Every original column, verbatim, keyed by header. */
  original: Record<string, unknown>
  /** The text handed to parseUniversal. */
  coordinate: string
  /** Row-level mapping failures discovered before universal parsing. */
  inputError?: string
  /** Overrides parser order metadata for explicitly mapped, fixed-order input. */
  fixedInterpretation?: Interpretation
}

export interface ParsedInput {
  headers: string[]
  rows: InputRow[]
}

export interface OutputRow {
  original: Record<string, unknown>
  interpretation: Interpretation
  status: RowStatus
  error: string
  /**
   * Generated format key → formatted value. Ordered pair formats use keys such
   * as DD:yx and DD:xy; formats without an order use their abbreviation.
   */
  formats: Record<string, string>
  /** Present unless status is 'error'; drives GeoJSON geometry. */
  decimal?: { lat: number; lng: number; altitude?: number }
}

/** One exported row, as its CSV cells, in a preview or results table. */
export interface BulkCsvRowEntry {
  kind: 'row'
  /** Zero-based position in the exported file. */
  rowIndex: number
  /** Zero-based source input record, when it can be determined. */
  sourceIndex?: number
  cells: string[]
}

/** One exported GeoJSON feature in a preview or results view. */
export interface BulkFeatureEntry {
  kind: 'feature'
  rowIndex: number
  sourceIndex?: number
  /** The feature exactly as exported, formatted with two-space indentation. */
  json: string
}

/**
 * Preview only: a sampled result that the error-row policy omits from the
 * export. It explains the omission and is never part of a download.
 */
export interface BulkOmittedErrorEntry {
  kind: 'omitted-error'
  sourceIndex: number
  interpretation: Interpretation
  error: string
  errorRows: ErrorRowMode
}

/** A request-level failure, as data, mirroring the route's error body. */
export interface BulkProblem {
  code: string
  message: string
  detail: Record<string, unknown>
}

/** Carries the HTTP status and error code the route should surface. */
export class BulkError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public detail: Record<string, unknown> = {}
  ) {
    super(message)
    this.name = 'BulkError'
  }
}
