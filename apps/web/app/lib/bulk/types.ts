import type { ErrorRowMode, Interpretation } from 'geoswap/bulk'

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

/** A request-level failure, as data, mirroring the bulk worker error shape. */
export interface BulkProblem {
  code: string
  message: string
  detail: Record<string, unknown>
}
