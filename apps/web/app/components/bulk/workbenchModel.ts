import type { BulkOutputFormat } from '@/lib/bulk/constants'
import type { BulkConversionView } from '@/lib/bulk/conversionState'
import type { BulkMapPoints } from '@/lib/bulk/mapPoints'
import type { BulkOptions } from '@/lib/bulk/options'
import {
  bulkPageOfRow,
  readBulkFullResults,
  type BulkExportFeature,
  type BulkFullResults,
  type BulkPageWindow
} from '@/lib/bulk/results'
import type { BulkSamplePreview } from '@/lib/bulk/sample'

/** Everything a full conversion needs, built from the current form. */
export interface BulkConvertRequest {
  file: File
  /** Source headers, from the file read once in the browser. */
  headers: string[]
  options: BulkOptions
  outputs: BulkOutputFormat[]
}

export interface BulkWorkbenchResults {
  full: BulkFullResults
  /** The exact response bodies; these are the downloads. */
  downloads: Partial<Record<BulkOutputFormat, Blob>>
}

export type BulkResultsTab = 'data' | 'map'

const contentTypes: Record<BulkOutputFormat, string> = {
  csv: 'text/csv;charset=utf-8',
  geojson: 'application/geo+json'
}

const outputLabel = (output: BulkOutputFormat) =>
  output === 'csv' ? 'CSV' : 'GeoJSON'

async function requestOutput(
  { file, options }: BulkConvertRequest,
  output: BulkOutputFormat,
  fetcher: typeof fetch
): Promise<string> {
  const body = new FormData()
  body.set('file', file)
  body.set('options', JSON.stringify(options))

  const response = await fetcher(`/api/convert/bulk?output=${output}`, {
    method: 'POST',
    body
  })

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as {
      error?: { message?: string }
    } | null

    throw new Error(
      `${outputLabel(output)} conversion failed: ${error?.error?.message ?? 'Conversion failed.'}`
    )
  }

  return response.text()
}

/**
 * Runs the server-authorized conversion for every selected output. If any
 * request fails the whole run fails, so no partial results are offered.
 */
export async function runBulkConversion(
  request: BulkConvertRequest,
  fetcher: typeof fetch = fetch
): Promise<BulkWorkbenchResults> {
  const bodies = await Promise.all(
    request.outputs.map(
      async (output) =>
        [output, await requestOutput(request, output, fetcher)] as const
    )
  )
  const responses = Object.fromEntries(bodies) as Partial<
    Record<BulkOutputFormat, string>
  >

  return {
    full: readBulkFullResults(responses, {
      headers: request.headers,
      options: request.options
    }),
    downloads: Object.fromEntries(
      bodies.map(([output, text]) => [
        output,
        new Blob([text], { type: contentTypes[output] })
      ])
    )
  }
}

/** The output the Data tab shows: the user's choice while it is selected. */
export const activePreviewOutput = (
  outputs: BulkOutputFormat[],
  chosen: BulkOutputFormat | null
): BulkOutputFormat =>
  chosen && outputs.includes(chosen) ? chosen : (outputs[0] ?? 'csv')

const count = (value: number) => value.toLocaleString('en-US')

/** "Rows 51–100 of 20,000" for one page of full results. */
export const rowRangeLabel = (
  { start, end }: BulkPageWindow,
  rowCount: number
) =>
  rowCount === 0
    ? 'No rows'
    : `Rows ${count(start + 1)}–${count(end)} of ${count(rowCount)}`

/** Points for the Map tab: the sample until full results exist. */
export function workbenchMapPoints(
  view: Pick<BulkConversionView<BulkWorkbenchResults>, 'results'>,
  preview: BulkSamplePreview | null
): { scope: 'sample' | 'full'; map: BulkMapPoints } | null {
  if (view.results) return { scope: 'full', map: view.results.full.map }
  if (preview?.status === 'ready') return { scope: 'sample', map: preview.map }

  return null
}

/** Where "View row" lands: the Data tab, on the page holding the row. */
export const viewRowTarget = (
  rowIndex: number,
  scope: 'sample' | 'full',
  pageSize?: number
) => ({
  tab: 'data' as const,
  pageIndex: scope === 'full' ? bulkPageOfRow(rowIndex, pageSize) : 0,
  rowIndex
})

export interface RecordField {
  name: string
  value: string
}

const fieldValue = (value: unknown) =>
  value === undefined || value === null
    ? ''
    : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value)

/** A row's original fields, as exported, for the map popup. */
export function recordFields(
  headers: string[],
  row: { cells?: string[]; feature?: BulkExportFeature }
): RecordField[] {
  return headers.map((name, index) => ({
    name,
    value: row.cells
      ? (row.cells[index] ?? '')
      : fieldValue(row.feature?.properties[name])
  }))
}

type NumberedEntry =
  | { kind: 'row' | 'feature'; rowIndex: number; sourceIndex?: number }
  | { kind: 'omitted-error' }

export interface EntryNumbering {
  label: 'Record' | 'Row'
  numberOf: (entry: { rowIndex: number; sourceIndex?: number }) => number
}

/**
 * Number exported rows by their source record, so both interpretations of a
 * record share its number and match "Record N" elsewhere. Falls back to output
 * row numbers where source records are unknown ('none' error rows).
 */
export function entryNumbering(entries: NumberedEntry[]): EntryNumbering {
  const bySource = entries.every(
    (entry) => entry.kind === 'omitted-error' || entry.sourceIndex !== undefined
  )

  return bySource
    ? {
        label: 'Record',
        numberOf: ({ rowIndex, sourceIndex }) => (sourceIndex ?? rowIndex) + 1
      }
    : { label: 'Row', numberOf: ({ rowIndex }) => rowIndex + 1 }
}
