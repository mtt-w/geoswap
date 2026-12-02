import { createCloudflareContext } from '@/lib/cloudflare.server'
import Papa from 'papaparse'
import { describe, expect, it, vi } from 'vitest'

import { errorRowModes } from './constants'
import type { BulkOptions } from './options'
import { bulkCsvPage, bulkPageWindow, readBulkFullResults } from './results'
import {
  bulkSampleSourceFromText,
  createBulkSamplePreviewer,
  type BulkSamplePreviewResult
} from './sample'
import type { OrderMode } from './types'

// The real route, signed in as a pro user, is the source of truth.
vi.mock('@/lib/session.server', () => ({
  getSession: async () => ({ user: { tier: 'pro' } })
}))
vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: async () => true
}))

const { action } = await import('@/api/convert/bulk')
const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const exportOf = async (
  text: string,
  filename: string,
  options: BulkOptions,
  output: 'csv' | 'geojson'
) => {
  const form = new FormData()
  form.set('file', new File([text], filename))
  form.set('options', JSON.stringify(options))

  const request = new Request(
    `https://geoswap.io/api/convert/bulk?output=${output}`,
    { method: 'POST', body: form }
  )
  const response = await action({
    request,
    url: new URL(request.url),
    context,
    params: {}
  } as never)

  expect(response.status).toBe(200)

  return response.text()
}

// More than ten inputs, covering every row outcome: ambiguous, valid in one
// order only, explicit order, no pair order, unparseable, bad separate
// columns, and generated-column collisions with the user's own headers.
const csvLocations = [
  '29.9792 31.1342',
  '10 120',
  'POINT(31.1342 29.9792)',
  '36R UU 17190 15540',
  'not-a-coordinate',
  '40°42′46″N 74°0′22″W',
  '200 100',
  '-33.8688, 151.2093',
  '9q8yyk8yt',
  '51.5 -0.12',
  '1.5 2.5',
  '48.8584 2.2945'
]
const csvText = [
  'name,location,status,latitude,lat,lng',
  ...csvLocations.map(
    (location, index) =>
      `"Place, ${index}","${location}",s${index},${index},${index % 3 === 0 ? 'bad' : 10 + index},${index * 3}`
  )
].join('\r\n')
const txtText = csvLocations.join('\n')
const geoJsonText = JSON.stringify({
  type: 'FeatureCollection',
  features: Array.from({ length: 13 }, (_, index) => ({
    type: 'Feature',
    properties:
      index === 12
        ? { name: 'late', interpretation: 'mine' }
        : { name: `f${index}`, nested: { values: [index, null] } },
    geometry: {
      type: 'Point',
      coordinates:
        index === 4 ? [10, 95] : [index * 10 - 60, index * 5 - 30, index]
    }
  }))
})

const formats = ['DD_YX', 'DD_XY', 'DMS_XY', 'PDDM_YX', 'MGRS', 'GEO', 'JSON']

const sources: [string, string, Partial<BulkOptions>][] = [
  [
    'single.csv',
    csvText,
    {
      fileType: 'csv',
      csvMapping: { type: 'single', coordinateColumn: 'location' }
    }
  ],
  [
    'separate.csv',
    csvText,
    {
      fileType: 'csv',
      csvMapping: {
        type: 'separate',
        latitudeColumn: 'lat',
        longitudeColumn: 'lng'
      }
    }
  ],
  ['list.txt', txtText, { fileType: 'txt' }],
  ['points.geojson', geoJsonText, { fileType: 'geojson' }]
]

const cases = sources.flatMap(([filename, text, source]) =>
  (['yx', 'xy', 'both'] as OrderMode[]).flatMap((order) =>
    errorRowModes.map((errorRows, index) => ({
      filename,
      text,
      options: {
        ...source,
        order,
        errorRows,
        formats,
        precision: (['low', 'medium', 'high'] as const)[index],
        padDecimals: index !== 1
      } as BulkOptions
    }))
  )
)

const exportedRows = (preview: BulkSamplePreviewResult) =>
  preview.csv.entries.filter((entry) => entry.kind === 'row')

describe('sample preview parity with the bulk route', () => {
  it('uses fixtures that exercise doubled rows and omitted errors', () => {
    const preview = (index: number) => {
      const { text, options } = cases[index]
      const result = createBulkSamplePreviewer(
        bulkSampleSourceFromText(text, options.fileType)
      )(options)

      if (result.status !== 'ready') throw new Error(result.problem.message)
      return result
    }
    const bothAll = cases.findIndex(
      ({ filename, options }) =>
        filename === 'single.csv' &&
        options.order === 'both' &&
        options.errorRows === 'all'
    )
    const bothNone = bothAll + 2

    expect(exportedRows(preview(bothAll)).length).toBeGreaterThan(10)
    expect(preview(bothAll).omittedErrorCount).toBe(0)
    expect(preview(bothAll + 1).omittedErrorCount).toBeGreaterThan(0)
    expect(preview(bothNone).omittedErrorCount).toBeGreaterThan(
      preview(bothAll + 1).omittedErrorCount
    )
  })

  it.each(cases)(
    '$filename $options.order $options.errorRows',
    async ({ filename, text, options }) => {
      const source = bulkSampleSourceFromText(text, options.fileType)
      const preview = createBulkSamplePreviewer(source)(options)

      expect(preview.status).toBe('ready')
      if (preview.status !== 'ready' || source.status !== 'ready') return

      const csv = await exportOf(text, filename, options, 'csv')
      const geojson = await exportOf(text, filename, options, 'geojson')
      const [columns, ...cells] = Papa.parse<string[]>(csv, {
        delimiter: ',',
        newline: '\n'
      }).data
      const { features } = JSON.parse(geojson) as { features: unknown[] }
      const rows = exportedRows(preview)
      const sampled = rows.length

      // Same columns, in order, and the export's first rows, cell for cell.
      expect(preview.csv.columns).toEqual(columns)
      expect(rows.map((row) => row.cells)).toEqual(cells.slice(0, sampled))
      // GeoJSON holds only the rows with a point: the preview's features
      // are the export's first features, in order.
      const previewFeatures = preview.geojson.entries.flatMap((entry) =>
        entry.kind === 'feature' ? [entry.json] : []
      )

      expect(previewFeatures).toEqual(
        features
          .slice(0, previewFeatures.length)
          .map((feature) => JSON.stringify(feature, null, 2))
      )

      // Preview-only entries are never exported: the next exported row
      // belongs to the first input outside the sample.
      const full = readBulkFullResults(
        { csv, geojson },
        { headers: source.headers, options }
      )
      const pageEntries = bulkCsvPage(
        full,
        bulkPageWindow(full.rowCount, 0, 100)
      )

      expect(full.rowCount).toBeGreaterThan(sampled)
      if (options.errorRows !== 'none') {
        expect(full.sourceIndexes.slice(0, sampled)).toEqual(
          rows.map((row) => row.sourceIndex)
        )
        expect(full.sourceIndexes[sampled]).toBe(preview.sampledInputCount)
      }
      expect(pageEntries.slice(0, sampled).map((entry) => entry.cells)).toEqual(
        rows.map((row) => row.cells)
      )

      // The sample map is the full map's sampled prefix, apart from source
      // indexes that cannot be recovered when errors are excluded.
      const fullPoints = full.map.points.features.filter(
        (point) => point.properties.rowIndex < sampled
      )
      const withoutSource = (points: typeof fullPoints) =>
        points.map(({ properties: { sourceIndex: _, ...rest }, ...point }) => ({
          ...point,
          properties: rest
        }))

      expect(withoutSource(preview.map.points.features)).toEqual(
        withoutSource(fullPoints)
      )
    }
  )
})
