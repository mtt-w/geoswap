import { describe, expect, it } from 'vitest'

import { parseBulkOptions, validateBulkOptions } from './options'
import { BulkError } from './types'

const validOptions = {
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  order: 'yx',
  formats: ['DD_YX', 'DD_XY', 'MGRS'],
  precision: 'medium',
  padDecimals: false
}

const parse = (overrides: Record<string, unknown> = {}) =>
  parseBulkOptions(JSON.stringify({ ...validOptions, ...overrides }))

const codeOf = (run: () => unknown) => {
  try {
    run()
    return null
  } catch (error) {
    return error instanceof BulkError ? error.code : null
  }
}

describe('parseBulkOptions', () => {
  it('accepts supported options and trims the CSV column', () => {
    expect(
      parse({
        csvMapping: { type: 'single', coordinateColumn: ' location ' }
      })
    ).toEqual({ ...validOptions, errorRows: 'all', formatErrors: 'reason' })
  })

  it.each(['all', 'failed-inputs', 'none'])(
    'accepts the %s error-row mode',
    (errorRows) => {
      expect(parse({ errorRows }).errorRows).toBe(errorRows)
    }
  )

  it('rejects malformed error-row modes', () => {
    for (const errorRows of [null, true, 'skip', [], {}]) {
      expect(codeOf(() => parse({ errorRows }))).toBe('invalid_request')
    }
  })

  it.each(['reason', 'blank'])('accepts the %s format-error mode', (mode) => {
    expect(parse({ formatErrors: mode }).formatErrors).toBe(mode)
  })

  it('rejects malformed format-error modes', () => {
    for (const formatErrors of [null, true, 'hide', [], {}]) {
      expect(codeOf(() => parse({ formatErrors }))).toBe('invalid_request')
    }
  })

  it('accepts TXT without a CSV mapping', () => {
    expect(parse({ fileType: 'txt', csvMapping: undefined })).toMatchObject({
      fileType: 'txt',
      csvMapping: undefined
    })
  })

  it('does not require a CSV mapping for GeoJSON', () => {
    expect(parse({ fileType: 'geojson', csvMapping: undefined })).toMatchObject(
      {
        fileType: 'geojson',
        csvMapping: undefined
      }
    )
  })

  it('accepts separate latitude, longitude, and optional altitude columns', () => {
    expect(
      parse({
        csvMapping: {
          type: 'separate',
          latitudeColumn: ' lat ',
          longitudeColumn: ' lng ',
          altitudeColumn: ' elevation '
        }
      })
    ).toMatchObject({
      csvMapping: {
        type: 'separate',
        latitudeColumn: 'lat',
        longitudeColumn: 'lng',
        altitudeColumn: 'elevation'
      }
    })
  })

  it('rejects malformed JSON and non-object options', () => {
    expect(codeOf(() => parseBulkOptions('{'))).toBe('invalid_request')
    expect(codeOf(() => parseBulkOptions('[]'))).toBe('invalid_request')
  })

  it('rejects unsupported file types and order modes', () => {
    expect(codeOf(() => parse({ fileType: 'kml' }))).toBe('invalid_request')
    expect(codeOf(() => parse({ order: 'sideways' }))).toBe('invalid_request')
  })

  it('accepts extension-compatible precision and decimal padding options', () => {
    expect(parse({ precision: 'high', padDecimals: true })).toMatchObject({
      precision: 'high',
      padDecimals: true
    })
  })

  it('rejects missing or unsupported precision and decimal padding options', () => {
    expect(codeOf(() => parse({ precision: undefined }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ precision: 'med' }))).toBe('invalid_request')
    expect(codeOf(() => parse({ precision: 'advanced' }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ padDecimals: undefined }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ padDecimals: 'yes' }))).toBe('invalid_request')
  })

  it('rejects missing, duplicate, and unsupported formats', () => {
    expect(codeOf(() => parse({ formats: [] }))).toBe('invalid_request')
    expect(codeOf(() => parse({ formats: ['DD_YX', 'DD_YX'] }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ formats: ['NOT_REAL'] }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ formats: [{ format: 'DD' }] }))).toBe(
      'invalid_request'
    )
  })

  it('accepts each selected pair output order as its own format token', () => {
    expect(
      parse({
        formats: ['DD_YX', 'DMS_XY', 'MGRS']
      })
    ).toMatchObject({
      formats: ['DD_YX', 'DMS_XY', 'MGRS']
    })
  })

  it('rejects pair formats without a supported order suffix', () => {
    expect(codeOf(() => parse({ formats: ['DD'] }))).toBe('invalid_request')
    expect(codeOf(() => parse({ formats: ['DD_SIDEWAYS'] }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => parse({ formats: ['MGRS_XY'] }))).toBe(
      'invalid_request'
    )
  })

  it('requires a complete, non-overlapping mapping for CSV', () => {
    expect(codeOf(() => parse({ csvMapping: undefined }))).toBe(
      'invalid_request'
    )
    expect(
      codeOf(() =>
        parse({
          csvMapping: { type: 'single', coordinateColumn: ' ' }
        })
      )
    ).toBe('invalid_request')
    expect(
      codeOf(() =>
        parse({
          csvMapping: {
            type: 'separate',
            latitudeColumn: 'coordinate',
            longitudeColumn: 'coordinate'
          }
        })
      )
    ).toBe('invalid_request')
  })
})

describe('validateBulkOptions', () => {
  it('validates an options value exactly as parseBulkOptions does', () => {
    const value = {
      ...validOptions,
      csvMapping: { type: 'single', coordinateColumn: ' location ' }
    }

    expect(validateBulkOptions(value)).toEqual(
      parseBulkOptions(JSON.stringify(value))
    )
    expect(codeOf(() => validateBulkOptions({ ...value, formats: [] }))).toBe(
      'invalid_request'
    )
    expect(codeOf(() => validateBulkOptions(null))).toBe('invalid_request')
  })
})
