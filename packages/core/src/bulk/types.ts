import type { AxisOrder } from '../parseUniversal/types'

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

/** Structured bulk parsing, validation, or limit error. */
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
