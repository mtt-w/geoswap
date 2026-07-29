export type OrderMode = 'yx' | 'xy' | 'both'
export type OutputFormat = 'csv' | 'geojson'
export type RowStatus = 'ok' | 'assumed_order' | 'error'
export type Interpretation = 'yx' | 'xy' | 'n/a'

export interface InputRow {
  /** Every original column, verbatim, keyed by header. */
  original: Record<string, string>
  /** The text handed to parseUniversal. */
  coordinate: string
}

export interface ParsedInput {
  headers: string[]
  rows: InputRow[]
}

export interface OutputRow {
  original: Record<string, string>
  interpretation: Interpretation
  status: RowStatus
  error: string
  /** Format abbreviation (DD, MGRS, …) → formatted value. */
  formats: Record<string, string>
  /** Present unless status is 'error'; drives GeoJSON geometry. */
  decimal?: { lat: number; lng: number }
}

/** Carries the HTTP status and error code the route should surface. */
export class BulkError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public detail: Record<string, unknown> = {}
  ) {
    // Prefix with code so `toThrow(/code_name/)` matches error.message in
    // tests, and so logs/consoles show the machine-readable code at a glance.
    super(`${code}: ${message}`)
    this.name = 'BulkError'
  }
}
