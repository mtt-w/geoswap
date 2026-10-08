import type { ErrorRowMode } from './constants'
import type { OutputRow } from './types'

export function filterErrorRows(
  rows: OutputRow[],
  mode: ErrorRowMode
): OutputRow[] {
  if (mode === 'all') return rows
  if (mode === 'none') return rows.filter((row) => row.status === 'ok')

  // Interpretations share their input's original object. Object identity keeps
  // distinct source rows separate even when their column values are identical.
  const successfulInputs = new Set(
    rows.filter((row) => row.status === 'ok').map((row) => row.original)
  )

  return rows.filter(
    (row) => row.status === 'ok' || !successfulInputs.has(row.original)
  )
}
