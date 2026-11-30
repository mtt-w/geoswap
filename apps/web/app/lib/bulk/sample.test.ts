import { performance } from 'node:perf_hooks'
import { describe, expect, it } from 'vitest'

import { MAX_FILE_BYTES, ROW_CAP } from './constants'
import type { BulkOptions } from './options'
import {
  bulkSampleSourceFromText,
  createBulkSamplePreviewer,
  readBulkSampleSource,
  SAMPLE_INPUT_LIMIT,
  type BulkSamplePreview,
  type BulkSamplePreviewResult
} from './sample'

const csvOptions = (overrides: Partial<BulkOptions> = {}): BulkOptions => ({
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  order: 'yx',
  formats: ['DD_YX', 'DD_XY'],
  precision: 'medium',
  padDecimals: false,
  errorRows: 'all',
  formatErrors: 'reason',
  ...overrides
})

const csvFile = (locations: string[]) =>
  [
    'name,location,lat,lng',
    ...locations.map(
      (location, index) => `row-${index},"${location}",${index},${index * 2}`
    )
  ].join('\n')

// Both readings are valid for every one of these decimal pairs.
const ambiguousLocations = Array.from(
  { length: 12 },
  (_, index) => `${10 + index}.5 ${20 + index}.25`
)

const ready = (preview: BulkSamplePreview): BulkSamplePreviewResult => {
  if (preview.status !== 'ready') {
    throw new Error(`Expected a ready preview: ${preview.problem.message}`)
  }

  return preview
}

const previewOf = (text: string, options: BulkOptions) =>
  ready(
    createBulkSamplePreviewer(bulkSampleSourceFromText(text, options.fileType))(
      options
    )
  )

const rowEntries = (preview: BulkSamplePreviewResult) =>
  preview.csv.entries.filter((entry) => entry.kind === 'row')

const omittedEntries = (preview: BulkSamplePreviewResult) =>
  preview.csv.entries.filter((entry) => entry.kind === 'omitted-error')

describe('bulkSampleSourceFromText', () => {
  it('parses the whole file once but keeps only the sampled records', () => {
    const source = bulkSampleSourceFromText(csvFile(ambiguousLocations), 'csv')

    expect(source.status).toBe('ready')
    if (source.status !== 'ready' || source.table.fileType !== 'csv') return

    expect(source.inputCount).toBe(12)
    expect(source.table.records).toHaveLength(SAMPLE_INPUT_LIMIT)
    expect(source.headers).toEqual(['name', 'location', 'lat', 'lng'])
  })

  it('takes GeoJSON headers from every feature, as the route does', () => {
    const features = Array.from({ length: 12 }, (_, index) => ({
      type: 'Feature',
      properties:
        index === 11 ? { name: 'late', status: 'mine' } : { name: index },
      geometry: { type: 'Point', coordinates: [index, index] }
    }))
    const source = bulkSampleSourceFromText(
      JSON.stringify({ type: 'FeatureCollection', features }),
      'geojson'
    )

    expect(source.status === 'ready' && source.headers).toEqual([
      'name',
      'status'
    ])
  })

  it('reports file-level problems as data', () => {
    expect(bulkSampleSourceFromText('{nope', 'geojson')).toEqual({
      status: 'error',
      problem: {
        code: 'invalid_geojson',
        message: 'The file is not valid JSON.',
        detail: {}
      }
    })
  })

  it('rejects files over the upload limit without reading them', async () => {
    const oversized = {
      size: MAX_FILE_BYTES + 1,
      text: () => Promise.reject(new Error('must not be read'))
    } as Blob

    await expect(readBulkSampleSource(oversized, 'csv')).resolves.toEqual({
      status: 'error',
      problem: {
        code: 'file_too_large',
        message: 'Files are limited to 10MB.',
        detail: {}
      }
    })
  })

  it('reads a browser file', async () => {
    const file = new File(['29.97 31.13\n'], 'coords.txt')
    const source = await readBulkSampleSource(file, 'txt')

    expect(source.status === 'ready' && source.inputCount).toBe(1)
  })
})

describe('createBulkSamplePreviewer', () => {
  it('previews the first ten inputs with the export columns', () => {
    const preview = previewOf(csvFile(ambiguousLocations), csvOptions())

    expect(preview.inputCount).toBe(12)
    expect(preview.sampledInputCount).toBe(10)
    expect(preview.csv.columns).toEqual([
      'name',
      'location',
      'lat',
      'lng',
      'latitude',
      'longitude',
      'interpretation',
      'status',
      'error',
      'DD - Latitude, Longitude',
      'DD - Longitude, Latitude'
    ])
    expect(rowEntries(preview)[0]).toEqual({
      kind: 'row',
      rowIndex: 0,
      sourceIndex: 0,
      cells: [
        'row-0',
        '10.5 20.25',
        '0',
        '0',
        '10.5',
        '20.25',
        'yx',
        'ok',
        '',
        '10.5, 20.25',
        '20.25, 10.5'
      ]
    })
  })

  it('keeps both interpretations of every sampled input in Both mode', () => {
    const preview = previewOf(
      csvFile(ambiguousLocations),
      csvOptions({ order: 'both' })
    )
    const rows = rowEntries(preview)

    expect(rows).toHaveLength(20)
    expect(preview.exportedRowCount).toBe(20)
    expect(rows.map((row) => row.rowIndex)).toEqual(
      Array.from({ length: 20 }, (_, index) => index)
    )
    expect(rows.map((row) => row.sourceIndex)).toEqual(
      Array.from({ length: 10 }, (_, index) => [index, index]).flat()
    )
    expect(rows.map((row) => row.cells[6])).toEqual(
      Array.from({ length: 10 }, () => ['yx', 'xy']).flat()
    )
    expect(preview.geojson.entries).toHaveLength(20)
    expect(preview.map.points.features).toHaveLength(20)
  })

  it('shows rows omitted by failed-inputs as preview-only entries', () => {
    // Valid only as Y,X: the X,Y reading needs latitude 120.
    const preview = previewOf(
      csvFile(['10 120', 'not-a-coordinate']),
      csvOptions({ order: 'both', errorRows: 'failed-inputs' })
    )

    expect(preview.csv.entries.map((entry) => entry.kind)).toEqual([
      'row',
      'omitted-error',
      'row',
      'row'
    ])
    expect(omittedEntries(preview)).toEqual([
      {
        kind: 'omitted-error',
        sourceIndex: 0,
        interpretation: 'xy',
        error:
          'X,Y interpretation is invalid: latitude 120 is outside the valid range of -90 to 90.',
        errorRows: 'failed-inputs'
      }
    ])
    // The failed input has no success, so its errors stay in the export.
    expect(rowEntries(preview).map((row) => row.cells[7])).toEqual([
      'ok',
      'error',
      'error'
    ])
    expect(preview.exportedRowCount).toBe(3)
    expect(preview.omittedErrorCount).toBe(1)
  })

  it('shows every error as preview-only when errors are excluded', () => {
    const preview = previewOf(
      csvFile(['10 120', 'not-a-coordinate']),
      csvOptions({ order: 'both', errorRows: 'none' })
    )

    expect(preview.csv.entries.map((entry) => entry.kind)).toEqual([
      'row',
      'omitted-error',
      'omitted-error',
      'omitted-error'
    ])
    // The GeoJSON never holds error rows, so it has nothing to explain.
    expect(preview.geojson.entries.map((entry) => entry.kind)).toEqual([
      'feature'
    ])
    expect(omittedEntries(preview).map((entry) => entry.sourceIndex)).toEqual([
      0, 1, 1
    ])
    expect(preview.exportedRowCount).toBe(1)
    expect(preview.map.unplottedCount).toBe(0)
  })

  it('keeps exported error rows and counts them as unplotted', () => {
    const preview = previewOf(
      csvFile(['29.97 31.13', 'not-a-coordinate']),
      csvOptions()
    )

    expect(omittedEntries(preview)).toHaveLength(0)
    expect(rowEntries(preview)[1].cells.slice(4, 9)).toEqual([
      '',
      '',
      'yx',
      'error',
      expect.any(String)
    ])
    expect(preview.map.points.features).toHaveLength(1)
    expect(preview.map.unplottedCount).toBe(1)
  })

  it('applies precision and padding to the exported values', () => {
    const text = csvFile(['29.9792458 31.1342'])
    const low = rowEntries(previewOf(text, csvOptions({ precision: 'low' })))
    const padded = rowEntries(
      previewOf(text, csvOptions({ precision: 'high', padDecimals: true }))
    )

    expect(low[0].cells.slice(4, 6)).toEqual(['29.979', '31.134'])
    expect(padded[0].cells.slice(4, 6)).toEqual(['29.9792458', '31.1342000'])
  })

  it('formats each GeoJSON feature exactly as exported', () => {
    const preview = previewOf(
      csvFile(['29.97 31.13']),
      csvOptions({ formats: ['MGRS'] })
    )
    const [entry] = preview.geojson.entries

    expect(entry.kind).toBe('feature')
    if (entry.kind !== 'feature') return

    expect(entry.json).toContain('\n  "type": "Feature"')
    expect(JSON.parse(entry.json)).toEqual({
      type: 'Feature',
      properties: {
        name: 'row-0',
        location: '29.97 31.13',
        lat: '0',
        lng: '0',
        interpretation: 'yx',
        status: 'ok',
        error: '',
        MGRS: expect.any(String)
      },
      geometry: { type: 'Point', coordinates: [31.13, 29.97] }
    })
  })

  it('plots sampled results with their row, source, and exported coordinate', () => {
    const preview = previewOf(
      csvFile(['29.97 31.13']),
      csvOptions({ order: 'both' })
    )

    expect(preview.map.points.features).toEqual([
      {
        type: 'Feature',
        id: 0,
        geometry: { type: 'Point', coordinates: [31.13, 29.97] },
        properties: {
          rowIndex: 0,
          sourceIndex: 0,
          interpretation: 'yx',
          latitude: '29.97',
          longitude: '31.13'
        }
      },
      {
        type: 'Feature',
        id: 1,
        geometry: { type: 'Point', coordinates: [29.97, 31.13] },
        properties: {
          rowIndex: 1,
          sourceIndex: 0,
          interpretation: 'xy',
          latitude: '31.13',
          longitude: '29.97'
        }
      }
    ])
  })

  it('maps the sample once per CSV mapping, not per option change', () => {
    const previewer = createBulkSamplePreviewer(
      bulkSampleSourceFromText(csvFile(ambiguousLocations), 'csv')
    )
    const first = ready(previewer(csvOptions()))
    const reordered = ready(previewer(csvOptions({ order: 'xy' })))
    const reformatted = ready(
      previewer(csvOptions({ formats: ['MGRS'], precision: 'high' }))
    )
    const remapped = ready(
      previewer(
        csvOptions({
          csvMapping: {
            type: 'separate',
            latitudeColumn: 'lat',
            longitudeColumn: 'lng'
          }
        })
      )
    )

    expect(reordered.sample).toBe(first.sample)
    expect(reformatted.sample).toBe(first.sample)
    expect(remapped.sample).not.toBe(first.sample)
    expect(rowEntries(reordered)[0].cells[6]).toBe('xy')
    expect(rowEntries(remapped)[0].cells[6]).toBe('n/a')
  })

  it('surfaces problems in the same order as the route', async () => {
    const malformed = createBulkSamplePreviewer(
      bulkSampleSourceFromText('name,location\n"unterminated', 'csv')
    )
    const tooLarge = createBulkSamplePreviewer(
      await readBulkSampleSource({ size: MAX_FILE_BYTES + 1 } as Blob, 'csv')
    )

    expect(tooLarge(csvOptions({ formats: [] }))).toMatchObject({
      problem: { code: 'file_too_large' }
    })
    expect(malformed(csvOptions({ formats: [] }))).toMatchObject({
      problem: { code: 'invalid_request' }
    })
    expect(malformed(csvOptions())).toMatchObject({
      problem: { code: 'invalid_csv' }
    })
  })

  it('reports a missing mapped column and recovers when it is fixed', () => {
    const previewer = createBulkSamplePreviewer(
      bulkSampleSourceFromText(csvFile(['29.97 31.13']), 'csv')
    )

    expect(
      previewer(
        csvOptions({ csvMapping: { type: 'single', coordinateColumn: 'nope' } })
      )
    ).toEqual({
      status: 'error',
      problem: {
        code: 'column_not_found',
        message: 'No column named "nope" in the uploaded file.',
        detail: {
          column: 'nope',
          headers: ['name', 'location', 'lat', 'lng']
        }
      }
    })
    expect(previewer(csvOptions()).status).toBe('ready')
  })

  it('keeps parameter changes cheap on a file at the row cap', () => {
    const text = csvFile(
      Array.from(
        { length: ROW_CAP },
        (_, index) => `${index % 80}.5 ${index % 170}.25`
      )
    )
    const previewer = createBulkSamplePreviewer(
      bulkSampleSourceFromText(text, 'csv')
    )
    const changes = (['yx', 'xy', 'both'] as const).flatMap((order) =>
      (['low', 'medium', 'high'] as const).flatMap((precision) =>
        (['all', 'failed-inputs', 'none'] as const).map((errorRows) =>
          csvOptions({ order, precision, errorRows })
        )
      )
    )

    const started = performance.now()
    const previews = changes.map((options) => ready(previewer(options)))
    const elapsed = performance.now() - started

    expect(previews.every((preview) => preview.inputCount === ROW_CAP)).toBe(
      true
    )
    expect(
      previews.every(
        (preview) => preview.exportedRowCount <= 2 * SAMPLE_INPUT_LIMIT
      )
    ).toBe(true)
    // 27 changes convert 10 records each; converting 10,000 would take seconds.
    expect(elapsed).toBeLessThan(500)
  })

  it('reports the row cap with the route message', () => {
    const lines = Array.from({ length: ROW_CAP + 1 }, () => '29.97 31.13')
    const preview = createBulkSamplePreviewer(
      bulkSampleSourceFromText(lines.join('\n'), 'txt')
    )(csvOptions({ fileType: 'txt', csvMapping: undefined }))

    expect(preview).toEqual({
      status: 'error',
      problem: {
        code: 'row_cap_exceeded',
        message: `This file has ${(ROW_CAP + 1).toLocaleString()} rows; the limit is ${ROW_CAP.toLocaleString()}.`,
        detail: { cap: ROW_CAP, rows: ROW_CAP + 1 }
      }
    })
  })
})
