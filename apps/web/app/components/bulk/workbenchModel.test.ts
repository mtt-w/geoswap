import {
  bulkConversionFingerprint,
  bulkConversionReducer,
  initialBulkConversionState,
  selectBulkConversion
} from '@/lib/bulk/conversionState'
import { parseInput } from '@/lib/bulk/parseInput'
import {
  bulkCsv,
  bulkGeoJson,
  convertBulkRows,
  exportedBulkRows
} from '@/lib/bulk/pipeline'
import { BULK_PAGE_SIZE, bulkCsvPage, bulkPageWindow } from '@/lib/bulk/results'
import {
  bulkSampleSourceFromText,
  createBulkSamplePreviewer
} from '@/lib/bulk/sample'
import { describe, expect, it, vi } from 'vitest'

import {
  bulkRequestOptions,
  defaultBulkFormValues,
  type BulkFormValues
} from './bulkFormTypes'
import {
  activePreviewOutput,
  activeResultsTab,
  chooseResultsTab,
  entryNumbering,
  recordFields,
  recordPairs,
  recordStripes,
  rowRangeLabel,
  runBulkConversion,
  viewRowTarget,
  workbenchMapPoints,
  type BulkConvertRequest,
  type BulkWorkbenchResults
} from './workbenchModel'

const formatOptions = [
  { label: 'Decimal Degrees', value: 'DD' },
  { label: 'Military Grid Reference System', value: 'MGRS' }
]
const csvText =
  'name,location\nGiza,29.9792 31.1342\nBuoy,10 120\nNone,not-a-coordinate\n'
const file = new File([csvText], 'sites.csv', { lastModified: 1 })

const formValues = (
  overrides: Partial<BulkFormValues> = {}
): BulkFormValues => ({
  ...defaultBulkFormValues(formatOptions),
  coordinateColumn: 'location',
  file,
  order: 'both',
  ...overrides
})

const request = (
  overrides: Partial<BulkFormValues> = {}
): BulkConvertRequest => {
  const values = formValues(overrides)

  return {
    file,
    headers: ['name', 'location'],
    options: bulkRequestOptions(values, 'csv', formatOptions),
    outputs: values.outputs
  }
}

// Answers like /api/convert/bulk, from the same pipeline the route uses.
const serverFetch = (failing?: 'csv' | 'geojson') =>
  vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const output = new URL(
      String(url),
      'https://geoswap.test'
    ).searchParams.get('output')
    const options = JSON.parse(String((init?.body as FormData).get('options')))

    if (output === failing) {
      return Response.json(
        { error: { code: 'invalid_request', message: 'Server said no.' } },
        { status: 422 }
      )
    }

    const parsed = parseInput(csvText, options)
    const rows = exportedBulkRows(convertBulkRows(parsed, options), options)

    return output === 'csv'
      ? new Response(bulkCsv(rows, parsed.headers, options))
      : Response.json(bulkGeoJson(rows, parsed.headers, options))
  }) as unknown as typeof fetch

describe('bulkRequestOptions', () => {
  it('builds the submitted options from the form', () => {
    expect(
      bulkRequestOptions(
        formValues({
          csvMappingType: 'separate',
          latitudeColumn: 'lat',
          longitudeColumn: 'lng',
          formatSelections: { DD: ['xy'], MGRS: null },
          errorRows: 'none'
        }),
        'csv',
        formatOptions
      )
    ).toEqual({
      fileType: 'csv',
      csvMapping: {
        type: 'separate',
        latitudeColumn: 'lat',
        longitudeColumn: 'lng'
      },
      order: 'both',
      formats: ['DD_XY', 'MGRS'],
      precision: 'medium',
      padDecimals: false,
      errorRows: 'none',
      formatErrors: 'reason'
    })
    expect(
      bulkRequestOptions(formValues(), 'geojson', formatOptions).csvMapping
    ).toBeUndefined()
  })
})

describe('parameter-change invalidation', () => {
  it('hides full results once any submitted value changes', () => {
    const converted = request()
    const fingerprint = bulkConversionFingerprint(converted)
    const state = bulkConversionReducer<BulkWorkbenchResults>(
      bulkConversionReducer(initialBulkConversionState, {
        type: 'convert-started',
        fingerprint
      }),
      {
        type: 'convert-succeeded',
        fingerprint,
        results: {} as BulkWorkbenchResults
      }
    )

    expect(selectBulkConversion(state, fingerprint).canDownload).toBe(true)

    for (const change of [
      { precision: 'high' },
      { order: 'yx' },
      { errorRows: 'failed-inputs' },
      { outputs: ['csv', 'geojson'] },
      { coordinateColumn: 'name' }
    ] as Partial<BulkFormValues>[]) {
      const current = bulkConversionFingerprint(request(change))

      expect(selectBulkConversion(state, current)).toMatchObject({
        mode: 'sample',
        results: null,
        canDownload: false,
        parametersChanged: true
      })
    }
  })
})

describe('runBulkConversion', () => {
  it('reads every selected output and keeps the exact bodies as downloads', async () => {
    const fetcher = serverFetch()
    const results = await runBulkConversion(
      request({ outputs: ['csv', 'geojson'] }),
      fetcher
    )

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(results.full.rowCount).toBe(6)
    expect(results.full.csv?.rows).toHaveLength(6)
    // Only the rows with a point are GeoJSON features.
    expect(results.full.geojson?.features).toHaveLength(3)
    expect(results.downloads.csv?.type).toBe('text/csv;charset=utf-8')
    expect(await results.downloads.csv?.text()).toContain(
      'name,location,latitude,longitude,interpretation'
    )
    expect(
      JSON.parse((await results.downloads.geojson?.text()) ?? '')
    ).toMatchObject({ type: 'FeatureCollection' })
  })

  it('fails the whole run when any output fails', async () => {
    await expect(
      runBulkConversion(
        request({ outputs: ['csv', 'geojson'] }),
        serverFetch('geojson')
      )
    ).rejects.toThrow('GeoJSON conversion failed: Server said no.')
  })
})

describe('output switching', () => {
  it('shows the chosen output while it is selected', () => {
    expect(activePreviewOutput(['csv', 'geojson'], 'geojson')).toBe('geojson')
    expect(activePreviewOutput(['csv', 'geojson'], null)).toBe('csv')
    // Deselecting the chosen output falls back to the one that remains.
    expect(activePreviewOutput(['csv'], 'geojson')).toBe('csv')
    expect(activePreviewOutput(['geojson'], null)).toBe('geojson')
  })

  it('switches between the outputs and the map in one control', () => {
    const start = { output: null, map: false }
    const onMap = chooseResultsTab(start, 'map')
    const onGeoJson = chooseResultsTab(onMap, 'geojson')

    expect(activeResultsTab(['csv', 'geojson'], start)).toBe('csv')
    expect(activeResultsTab(['csv', 'geojson'], onMap)).toBe('map')
    expect(activeResultsTab(['csv', 'geojson'], onGeoJson)).toBe('geojson')
    // Leaving the map returns to the output that was showing.
    expect(
      activeResultsTab(['csv', 'geojson'], {
        ...chooseResultsTab(onGeoJson, 'map'),
        map: false
      })
    ).toBe('geojson')
    // A deselected output falls back to the one that remains.
    expect(activeResultsTab(['csv'], onGeoJson)).toBe('csv')
  })
})

describe('pagination labels', () => {
  it('describes the current page of full results', () => {
    expect(rowRangeLabel(bulkPageWindow(20_000, 1), 20_000)).toBe(
      'Rows 51–100 of 20,000'
    )
    expect(rowRangeLabel(bulkPageWindow(20_000, 399), 20_000)).toBe(
      'Rows 19,951–20,000 of 20,000'
    )
    expect(rowRangeLabel(bulkPageWindow(0, 0), 0)).toBe('No rows')
  })
})

describe('map scope and source-row links', () => {
  const source = bulkSampleSourceFromText(csvText, 'csv')
  const preview = createBulkSamplePreviewer(source)(request().options)

  it('maps sample points until full results exist', async () => {
    const full = await runBulkConversion(request(), serverFetch())

    expect(workbenchMapPoints({ results: null }, preview)).toMatchObject({
      scope: 'sample'
    })
    expect(workbenchMapPoints({ results: full }, preview)).toEqual({
      scope: 'full',
      map: full.full.map
    })
    expect(workbenchMapPoints({ results: null }, null)).toBeNull()
  })

  it('sends View row to the data page holding the row', () => {
    expect(viewRowTarget(5, 'sample')).toEqual({
      pageIndex: 0,
      rowIndex: 5
    })
    expect(viewRowTarget(BULK_PAGE_SIZE * 2 + 3, 'full')).toEqual({
      pageIndex: 2,
      rowIndex: BULK_PAGE_SIZE * 2 + 3
    })
    expect(viewRowTarget(19_999, 'full').pageIndex).toBe(399)
  })

  it('identifies a point’s source record by its exported fields', async () => {
    const { full } = await runBulkConversion(
      request({ outputs: ['csv', 'geojson'] }),
      serverFetch()
    )
    const point = full.map.points.features[1]
    const featureIndex =
      full.geojson?.featureIndexes[point.properties.rowIndex] ?? -1

    expect(point.properties).toMatchObject({ rowIndex: 1, sourceIndex: 0 })
    expect(
      recordFields(['name', 'location'], {
        feature: full.geojson?.features[featureIndex]
      })
    ).toEqual([
      { name: 'name', value: 'Giza' },
      { name: 'location', value: '29.9792 31.1342' }
    ])
    expect(recordFields(['name'], { cells: ['Buoy', 'x'] })).toEqual([
      { name: 'name', value: 'Buoy' }
    ])
  })
})

describe('entryNumbering', () => {
  const row = (rowIndex: number, sourceIndex?: number) => ({
    kind: 'row' as const,
    rowIndex,
    sourceIndex,
    cells: []
  })

  it('numbers rows by source record, shared by both interpretations', () => {
    const entries = [
      row(0, 0),
      row(1, 0),
      { kind: 'omitted-error' as const },
      row(2, 2)
    ]
    const numbering = entryNumbering(entries)

    expect(numbering.label).toBe('Record')
    expect(
      entries.flatMap((entry) =>
        entry.kind === 'row' ? [numbering.numberOf(entry)] : []
      )
    ).toEqual([1, 1, 3])
  })

  it('falls back to output rows when source records are unknown', async () => {
    const results = await runBulkConversion(
      request({ errorRows: 'none' }),
      serverFetch()
    )
    const numbering = entryNumbering(
      bulkCsvPage(results.full, bulkPageWindow(results.full.rowCount, 0))
    )

    expect(numbering.label).toBe('Row')
    expect(numbering.numberOf({ rowIndex: 4 })).toBe(5)
  })
})

describe('recordStripes', () => {
  it('shades alternate records, both readings of a record alike', () => {
    expect(
      recordStripes([
        { rowIndex: 0, sourceIndex: 0 },
        { rowIndex: 1, sourceIndex: 0 },
        { sourceIndex: 1 },
        { rowIndex: 2, sourceIndex: 1 },
        { rowIndex: 3, sourceIndex: 2 }
      ])
    ).toEqual([false, false, true, true, false])
  })

  it('bands each row alone when source records are unknown', () => {
    expect(
      recordStripes([{ rowIndex: 0 }, { rowIndex: 1 }, { rowIndex: 2 }])
    ).toEqual([false, true, false])
  })
})

describe('recordPairs', () => {
  const row = (sourceIndex?: number) => ({ kind: 'row', sourceIndex })

  it('marks the two readings of a record, side by side', () => {
    expect(recordPairs([row(0), row(0), row(1), row(2), row(2)])).toEqual([
      'first',
      'second',
      undefined,
      'first',
      'second'
    ])
  })

  it('pairs nothing where records are unknown or a reading was omitted', () => {
    expect(
      recordPairs([
        row(),
        row(),
        row(3),
        { kind: 'omitted-error', sourceIndex: 3 }
      ])
    ).toEqual([undefined, undefined, undefined, undefined])
  })
})
