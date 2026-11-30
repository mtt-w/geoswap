import { describe, expect, it } from 'vitest'

import {
  bulkConversionFingerprint,
  bulkConversionReducer,
  initialBulkConversionState,
  selectBulkConversion,
  type BulkConversionAction,
  type BulkConversionInputs,
  type BulkConversionState
} from './conversionState'

type Results = { csv: string }
type State = BulkConversionState<Results>

const inputs = (
  overrides: Partial<BulkConversionInputs['options']> = {},
  outputs: BulkConversionInputs['outputs'] = ['csv']
): BulkConversionInputs => ({
  file: { name: 'coords.csv', size: 120, lastModified: 1 },
  options: {
    fileType: 'csv',
    csvMapping: { type: 'single', coordinateColumn: 'location' },
    order: 'yx',
    formats: ['DD_YX'],
    precision: 'medium',
    padDecimals: false,
    errorRows: 'all',
    formatErrors: 'reason',
    ...overrides
  },
  outputs
})

const original = bulkConversionFingerprint(inputs())
const changed = bulkConversionFingerprint(inputs({ order: 'both' }))
const results: Results = { csv: 'name\nGiza' }

const run = (...actions: BulkConversionAction<Results>[]): State =>
  actions.reduce<State>(bulkConversionReducer, initialBulkConversionState)

const completed = () =>
  run(
    { type: 'convert-started', fingerprint: original },
    { type: 'convert-succeeded', fingerprint: original, results }
  )

describe('bulkConversionFingerprint', () => {
  it('changes with every parameter that affects the conversion', () => {
    const variants = [
      inputs({ order: 'xy' }),
      inputs({ formats: ['DD_XY'] }),
      inputs({ formats: ['DD_YX', 'MGRS'] }),
      inputs({ precision: 'high' }),
      inputs({ padDecimals: true }),
      inputs({ errorRows: 'none' }),
      inputs({ formatErrors: 'blank' }),
      inputs({ csvMapping: { type: 'single', coordinateColumn: 'other' } }),
      inputs({
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'lat',
          longitudeColumn: 'lng'
        }
      }),
      inputs({}, ['csv', 'geojson']),
      { ...inputs(), file: { name: 'coords.csv', size: 121, lastModified: 1 } }
    ].map(bulkConversionFingerprint)

    expect(new Set([original, ...variants]).size).toBe(variants.length + 1)
  })

  it('ignores object key order and output selection order', () => {
    const { options } = inputs()
    const reordered = {
      formatErrors: options.formatErrors,
      errorRows: options.errorRows,
      padDecimals: options.padDecimals,
      precision: options.precision,
      formats: options.formats,
      order: options.order,
      csvMapping: options.csvMapping,
      fileType: options.fileType
    }

    expect(bulkConversionFingerprint({ ...inputs(), options: reordered })).toBe(
      original
    )
    expect(bulkConversionFingerprint(inputs({}, ['geojson', 'csv']))).toBe(
      bulkConversionFingerprint(inputs({}, ['csv', 'geojson']))
    )
  })
})

describe('bulkConversionReducer', () => {
  it('starts in the live sample preview', () => {
    expect(selectBulkConversion(initialBulkConversionState, original)).toEqual({
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: false
    })
  })

  it('shows full results and allows downloads after conversion', () => {
    expect(selectBulkConversion(completed(), original)).toEqual({
      mode: 'complete',
      results,
      canDownload: true,
      parametersChanged: false
    })
  })

  it('returns to the sample preview when parameters change', () => {
    const state = bulkConversionReducer(completed(), {
      type: 'parameters-changed',
      fingerprint: changed
    })

    expect(state).toEqual({ mode: 'sample', parametersChanged: true })
    expect(selectBulkConversion(state, changed)).toMatchObject({
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: true
    })
  })

  it('requires a new conversion even if parameters change back', () => {
    const state = run(
      { type: 'convert-started', fingerprint: original },
      { type: 'convert-succeeded', fingerprint: original, results },
      { type: 'parameters-changed', fingerprint: changed },
      { type: 'parameters-changed', fingerprint: original }
    )

    expect(selectBulkConversion(state, original)).toMatchObject({
      mode: 'sample',
      canDownload: false,
      parametersChanged: true
    })
  })

  it('never offers stale results before the change is dispatched', () => {
    expect(selectBulkConversion(completed(), changed)).toMatchObject({
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: true
    })
  })

  it('ignores an unchanged fingerprint', () => {
    const state = completed()

    expect(
      bulkConversionReducer(state, {
        type: 'parameters-changed',
        fingerprint: original
      })
    ).toBe(state)
  })

  it('discards a response for parameters that changed mid-conversion', () => {
    const state = run(
      { type: 'convert-started', fingerprint: original },
      { type: 'parameters-changed', fingerprint: changed },
      { type: 'convert-succeeded', fingerprint: original, results }
    )

    expect(state).toEqual({ mode: 'sample', parametersChanged: true })
  })

  it('keeps only the latest conversion when one is restarted', () => {
    const state = run(
      { type: 'convert-started', fingerprint: original },
      { type: 'convert-started', fingerprint: changed },
      { type: 'convert-succeeded', fingerprint: original, results },
      { type: 'convert-failed', fingerprint: original, error: 'Old failure' }
    )

    expect(selectBulkConversion(state, changed).mode).toBe('converting')
  })

  it('returns to the sample with an error when conversion fails', () => {
    const state = run(
      { type: 'convert-started', fingerprint: original },
      { type: 'convert-failed', fingerprint: original, error: 'Too many rows' }
    )

    expect(selectBulkConversion(state, original)).toEqual({
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: false,
      error: 'Too many rows'
    })
  })

  it('clears everything on reset', () => {
    expect(bulkConversionReducer(completed(), { type: 'reset' })).toBe(
      initialBulkConversionState
    )
  })
})
