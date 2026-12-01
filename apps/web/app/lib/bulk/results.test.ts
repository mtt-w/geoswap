import { performance } from 'node:perf_hooks'
import { describe, expect, it } from 'vitest'

import { errorRowModes, ROW_CAP } from './constants'
import { bulkPointBounds } from './mapPoints'
import type { BulkOptions } from './options'
import { parseInput } from './parseInput'
import {
  bulkCsv,
  bulkGeoJson,
  convertBulkRows,
  exportedBulkRows
} from './pipeline'
import {
  BULK_PAGE_SIZE,
  bulkCsvPage,
  bulkGeoJsonPage,
  bulkPageOfRow,
  bulkPageWindow,
  readBulkFullResults,
  type BulkFullResults
} from './results'
import type { OrderMode, OutputRow } from './types'

const options = (overrides: Partial<BulkOptions> = {}): BulkOptions => ({
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  order: 'both',
  formats: ['DD_YX', 'MGRS'],
  precision: 'medium',
  padDecimals: false,
  errorRows: 'all',
  formatErrors: 'reason',
  ...overrides
})

// Duplicate records and a colliding "interpretation" header are deliberate.
const locations = [
  '29.9792 31.1342',
  '29.9792 31.1342',
  '10 120',
  '10 120',
  'not-a-coordinate',
  'not-a-coordinate',
  '36R UU 17190 15540',
  'POINT(31.1342 29.9792)',
  '200 100',
  '51.5 -0.12'
]
const csvText = [
  'interpretation,location',
  ...locations.map((location) => `same,"${location}"`)
].join('\n')

/** What the route would return, plus each exported row's true source. */
function exportFor(text: string, bulkOptions: BulkOptions) {
  const parsed = parseInput(text, bulkOptions)
  const sources = new Map(
    parsed.rows.map((row, index) => [row.original, index])
  )
  const rows = exportedBulkRows(
    convertBulkRows(parsed, bulkOptions),
    bulkOptions
  )

  return {
    headers: parsed.headers,
    csv: bulkCsv(rows, parsed.headers, bulkOptions),
    geojson: JSON.stringify(bulkGeoJson(rows, parsed.headers, bulkOptions)),
    pointCount: rows.filter((row) => row.decimal).length,
    truth: rows.map((row) => sources.get(row.original))
  }
}

// The points as plotted, without the row and record they were numbered by.
const pointsOf = (map: BulkFullResults['map']) =>
  map.points.features.map(({ geometry, properties }) => ({
    geometry,
    interpretation: properties.interpretation,
    latitude: properties.latitude,
    longitude: properties.longitude
  }))

describe('readBulkFullResults', () => {
  it.each(
    (['yx', 'xy', 'both'] as OrderMode[]).flatMap((order) =>
      errorRowModes.map((errorRows) => ({ order, errorRows }))
    )
  )(
    'recovers source records for $order / $errorRows',
    ({ order, errorRows }) => {
      const bulkOptions = options({ order, errorRows })
      const { headers, csv, geojson, pointCount, truth } = exportFor(
        csvText,
        bulkOptions
      )

      for (const responses of [{ csv }, { csv, geojson }]) {
        const results = readBulkFullResults(responses, {
          headers,
          options: bulkOptions
        })

        expect(results.rowCount).toBe(truth.length)
        expect(results.sourceIndexes).toEqual(
          errorRows === 'none' ? truth.map(() => undefined) : truth
        )
      }

      // GeoJSON alone holds only the rows with a point, so an input whose
      // readings all failed leaves no trace and records cannot be recovered.
      const fromGeoJson = readBulkFullResults(
        { geojson },
        { headers, options: bulkOptions }
      )

      expect(fromGeoJson.rowCount).toBe(pointCount)
      expect(fromGeoJson.sourceIndexes).toEqual(
        Array.from({ length: pointCount }, () => undefined)
      )
    }
  )

  it('recovers sources for separate columns, TXT, and GeoJSON input', () => {
    const geojson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        [1, 2],
        [10, 95],
        [1, 2]
      ].map((coordinates) => ({
        type: 'Feature',
        properties: { name: 'same' },
        geometry: { type: 'Point', coordinates }
      }))
    })

    for (const [text, overrides] of [
      [
        'lat,lng\n1,2\nbad,2\n1,2',
        {
          csvMapping: {
            type: 'separate',
            latitudeColumn: 'lat',
            longitudeColumn: 'lng'
          }
        }
      ],
      [locations.join('\n'), { fileType: 'txt', csvMapping: undefined }],
      [geojson, { fileType: 'geojson', csvMapping: undefined }]
    ] as const) {
      const bulkOptions = options(overrides)
      const { headers, csv, truth } = exportFor(text, bulkOptions)

      expect(
        readBulkFullResults({ csv }, { headers, options: bulkOptions })
          .sourceIndexes
      ).toEqual(truth)
    }
  })

  it('plots successful rows and counts the rest', () => {
    const bulkOptions = options({ order: 'yx', precision: 'low' })
    const { headers, csv, geojson } = exportFor(csvText, bulkOptions)
    const fromCsv = readBulkFullResults(
      { csv },
      { headers, options: bulkOptions }
    )
    const fromBoth = readBulkFullResults(
      { csv, geojson },
      { headers, options: bulkOptions }
    )
    const fromGeoJson = readBulkFullResults(
      { geojson },
      { headers, options: bulkOptions }
    )

    expect(fromCsv.map.unplottedCount).toBe(3)
    expect(fromCsv.map.points.features[0]).toEqual({
      type: 'Feature',
      id: 0,
      // Conversion applies the precision preset to the decimal coordinate.
      geometry: { type: 'Point', coordinates: [31.134, 29.979] },
      properties: {
        rowIndex: 0,
        sourceIndex: 0,
        interpretation: 'yx',
        latitude: '29.979',
        longitude: '31.134'
      }
    })
    expect(fromBoth.map).toEqual(fromCsv.map)
    // GeoJSON alone has only the points, numbered by feature: the same
    // points, with nothing left unplotted.
    expect(fromGeoJson.map.unplottedCount).toBe(0)
    expect(pointsOf(fromGeoJson.map)).toEqual(pointsOf(fromCsv.map))
  })

  it('derives identical points from either download', () => {
    for (const precision of ['low', 'medium', 'high'] as const) {
      for (const padDecimals of [false, true]) {
        const bulkOptions = options({ precision, padDecimals })
        const { headers, csv, geojson } = exportFor(csvText, bulkOptions)
        const read = (responses: { csv?: string; geojson?: string }) =>
          readBulkFullResults(responses, { headers, options: bulkOptions }).map

        expect(pointsOf(read({ geojson }))).toEqual(pointsOf(read({ csv })))
        expect(read({ csv, geojson })).toEqual(read({ csv }))
      }
    }
  })

  it('reads generated columns that were renamed to avoid user headers', () => {
    const bulkOptions = options({ order: 'xy' })
    const { headers, csv } = exportFor(csvText, bulkOptions)
    const results = readBulkFullResults(
      { csv },
      { headers, options: bulkOptions }
    )

    expect(results.csv?.columns.slice(0, 5)).toEqual([
      'interpretation',
      'location',
      'latitude',
      'longitude',
      'interpretation_1'
    ])
    expect(results.map.points.features[0].properties.interpretation).toBe('xy')
  })

  it('reads a CSV with an altitude column', () => {
    const bulkOptions = options({ order: 'yx' })
    const { headers, csv, truth } = exportFor(
      ['location', '"29.9792 31.1342 250"', '"51.5 -0.12"'].join('\n'),
      bulkOptions
    )
    const results = readBulkFullResults(
      { csv },
      { headers, options: bulkOptions }
    )

    expect(results.csv?.columns.slice(0, 4)).toEqual([
      'location',
      'latitude',
      'longitude',
      'altitude'
    ])
    expect(results.sourceIndexes).toEqual(truth)
    expect(pointsOf(results.map)).toMatchObject([
      { latitude: '29.9792', longitude: '31.1342' },
      { latitude: '51.5', longitude: '-0.12' }
    ])
  })

  it('rejects responses that do not match the options', () => {
    const bulkOptions = options()
    const { headers, csv } = exportFor(csvText, bulkOptions)
    const read =
      (
        responses: Parameters<typeof readBulkFullResults>[0],
        overrides: Partial<BulkOptions> = {}
      ) =>
      () =>
        readBulkFullResults(responses, {
          headers,
          options: options(overrides)
        })
    const mismatch = { name: 'BulkError', code: 'result_mismatch' }

    expect(read({})).toThrow(expect.objectContaining(mismatch))
    expect(read({ csv }, { formats: ['MGRS'] })).toThrow(
      expect.objectContaining(mismatch)
    )
    expect(read({ geojson: '{"type":"Feature"}' })).toThrow(
      expect.objectContaining(mismatch)
    )
    expect(read({ geojson: 'nope' })).toThrow(expect.objectContaining(mismatch))
    expect(
      read({ csv, geojson: '{"type":"FeatureCollection","features":[]}' })
    ).toThrow(expect.objectContaining(mismatch))
  })
})

describe('paging', () => {
  it('clamps page windows to the available rows', () => {
    expect(bulkPageWindow(0, 3)).toEqual({
      pageIndex: 0,
      pageCount: 1,
      start: 0,
      end: 0
    })
    expect(bulkPageWindow(120, -1, 50)).toMatchObject({ pageIndex: 0, end: 50 })
    expect(bulkPageWindow(120, 9, 50)).toEqual({
      pageIndex: 2,
      pageCount: 3,
      start: 100,
      end: 120
    })
  })

  it('finds the page a row lands on', () => {
    expect(bulkPageOfRow(0)).toBe(0)
    expect(bulkPageOfRow(BULK_PAGE_SIZE - 1)).toBe(0)
    expect(bulkPageOfRow(BULK_PAGE_SIZE)).toBe(1)
    expect(bulkPageOfRow(25, 10)).toBe(2)
  })

  it('returns only the requested page of CSV rows and GeoJSON features', () => {
    const bulkOptions = options()
    const { headers, csv, geojson } = exportFor(csvText, bulkOptions)
    const results = readBulkFullResults(
      { csv, geojson },
      { headers, options: bulkOptions }
    )
    const window = bulkPageWindow(results.rowCount, 1, 4)
    const csvRows = bulkCsvPage(results, window)
    const features = bulkGeoJsonPage(results, window)

    // The page's error rows have no feature.
    const withPoints = csvRows.filter(
      (row) => results.geojson?.featureIndexes[row.rowIndex] !== undefined
    )

    expect(csvRows.map((row) => row.rowIndex)).toEqual([4, 5, 6, 7])
    expect(csvRows[0].cells).toEqual(results.csv?.rows[4])
    expect(withPoints.length).toBeLessThan(csvRows.length)
    expect(
      features.map(({ rowIndex, sourceIndex }) => [rowIndex, sourceIndex])
    ).toEqual(
      withPoints.map(({ rowIndex, sourceIndex }) => [rowIndex, sourceIndex])
    )
    expect(JSON.parse(features[0].json)).toEqual(
      results.geojson?.features[
        results.geojson.featureIndexes[features[0].rowIndex] ?? -1
      ]
    )
    expect(bulkCsvPage({ ...results, csv: undefined }, window)).toEqual([])
  })
})

describe('at the supported limits', () => {
  // 10,000 inputs in Both mode: 20,000 output rows. Rows are built directly so
  // only the client-side work is timed, through the real serializers.
  const limitRows = (): OutputRow[] =>
    Array.from({ length: ROW_CAP }, (_, index): OutputRow[] => {
      const original = { id: String(index), location: `${index}` }
      const lat = (index % 170) - 85 + 0.123456
      const lng = (index % 350) - 175 + 0.654321

      return [
        {
          original,
          interpretation: 'yx',
          status: 'ok',
          error: '',
          formats: { 'DD:yx': `${lat}, ${lng}` },
          decimal: { lat, lng }
        },
        index % 10 === 0
          ? {
              original,
              interpretation: 'xy',
              status: 'error',
              error: 'X,Y interpretation is invalid.',
              formats: {}
            }
          : {
              original,
              interpretation: 'xy',
              status: 'ok',
              error: '',
              formats: { 'DD:yx': `${lng}, ${lat}` },
              decimal: { lat: lng / 2, lng: lat * 2 }
            }
      ]
    }).flat()

  it('reads, pages, and plots 20,000 rows within bounds', () => {
    const bulkOptions = options({ formats: ['DD_YX'] })
    const headers = ['id', 'location']
    const rows = limitRows()
    const csv = bulkCsv(rows, headers, bulkOptions)
    const geojson = JSON.stringify(bulkGeoJson(rows, headers, bulkOptions))

    const started = performance.now()
    const results = readBulkFullResults(
      { csv, geojson },
      { headers, options: bulkOptions }
    )
    const lastPage = bulkPageWindow(results.rowCount, Infinity)
    const csvPage = bulkCsvPage(results, lastPage)
    const featurePage = bulkGeoJsonPage(results, lastPage)
    const bounds = bulkPointBounds(results.map.points)
    const elapsed = performance.now() - started

    expect(results.rowCount).toBe(20_000)
    expect(results.sourceIndexes[19_999]).toBe(9_999)
    expect(results.map.points.features).toHaveLength(19_000)
    expect(results.map.unplottedCount).toBe(1_000)
    expect(bounds).not.toBeNull()
    // Only the requested page is materialized and formatted.
    expect(lastPage.pageIndex).toBe(399)
    expect(csvPage).toHaveLength(BULK_PAGE_SIZE)
    expect(featurePage).toHaveLength(
      csvPage.filter(
        (row) => results.geojson?.featureIndexes[row.rowIndex] !== undefined
      ).length
    )
    // About 55ms locally; the bound leaves ample headroom for CI.
    expect(elapsed).toBeLessThan(1_000)
  })
})
