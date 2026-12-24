import { defaultUserSettings } from '@/utils/settings'
import { detectFormat } from 'geoswap'
import { describe, expect, it } from 'vitest'

import { parseSubmittedCoordinates } from './parseSubmittedCoordinates'

describe('parseSubmittedCoordinates', () => {
  it.each([
    ['40;74;250m', 74],
    ['40,-74,250', -74]
  ] as const)('submits %s as decimal degrees with altitude', (input, lng) => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      input,
      detectFormat(input),
      defaultUserSettings
    )
    expect(fallbackInfo).toBeUndefined()
    expect(parseResult).toMatchObject({
      detectedFormat: 'DD',
      interpretations: [
        { decimal: { lat: 40, lng, altitude: 250 } },
        { decimal: { lat: lng, lng: 40, altitude: 250 } }
      ]
    })
  })

  it.each([
    ['31d08m03.12s 29d58m45.84e', 'DMS', { lat: -31.1342, lng: 29.9794 }],
    ['31d08m03.12S E 29d58m45.84', 'DMS', { lat: -31.1342, lng: 29.9794 }],
    ['N40,W74,250', 'DD', { lat: 40, lng: -74, altitude: 250 }],
    ['40N74W', 'DD', { lat: 40, lng: -74 }]
  ] as const)(
    'submits %s with the intended directions',
    (input, detectedFormat, decimal) => {
      const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
        input,
        detectFormat(input),
        defaultUserSettings
      )
      expect(fallbackInfo).toBeUndefined()
      expect(parseResult).toMatchObject({ detectedFormat, decimal })
    }
  )

  it('rejects wrapped feet even when DD is selected', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      '(40;74;250ft)',
      'DD',
      defaultUserSettings
    )
    expect(fallbackInfo).toBeUndefined()
    expect(parseResult).toMatchObject({ error: { code: 'INVALID_FORMAT' } })
  })

  it('preserves both readings for decimal commas on submit', () => {
    const input = '31,1342; 29,9794'
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      input,
      detectFormat(input),
      defaultUserSettings
    )
    expect(fallbackInfo).toBeUndefined()
    expect(parseResult).toMatchObject({
      interpretations: [
        { decimal: { lat: 31.1342, lng: 29.9794 } },
        { decimal: { lat: 29.9794, lng: 31.1342 } }
      ]
    })
  })

  it('uses the selected format override on submit when valid', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      '5903.750N05037.500W',
      'DDM_PACKED',
      defaultUserSettings
    )

    expect('error' in parseResult).toBe(false)
    expect(fallbackInfo).toBeUndefined()

    if (!('error' in parseResult)) {
      expect(parseResult.detectedFormat).toBe('DDM_PACKED')
    }
  })

  it('auto-detects packed DMS in whole seconds, not a geohash', () => {
    const { parseResult } = parseSubmittedCoordinates(
      '402646N0795856W',
      'Unknown',
      defaultUserSettings
    )

    expect(parseResult).toMatchObject({
      detectedFormat: 'DMS_PACKED',
      decimal: { lat: 40.44611, lng: -79.98222 }
    })
  })

  it('submits GEOREF with complete longitude and latitude minute groups', () => {
    const { parseResult } = parseSubmittedCoordinates(
      'NGAA150075',
      'Unknown',
      defaultUserSettings
    )

    expect(parseResult).toMatchObject({
      detectedFormat: 'GEOREF',
      decimal: { lat: 0.125, lng: 0.25 },
      georef: 'NGAA15000750'
    })
  })

  it('falls back to auto-detect when the selected format fails', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      '5903.750N05037.500W',
      'DD',
      defaultUserSettings
    )

    expect('error' in parseResult).toBe(false)
    expect(fallbackInfo).toEqual({
      selectedFormat: 'DD',
      detectedFormat: 'DDM_PACKED'
    })
  })

  it('reports altitude as not allowed for UTM instead of a lat/lon range error', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      '17 N 589138.14 4477813.19 250',
      'Unknown',
      defaultUserSettings
    )

    expect(fallbackInfo).toBeUndefined()
    expect('error' in parseResult && parseResult.error.code).toBe(
      'ALTITUDE_NOT_ALLOWED'
    )
  })

  it('uses auto-detect when no explicit format is selected', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      '5903.750N05037.500W',
      'Unknown',
      defaultUserSettings
    )

    expect('error' in parseResult).toBe(false)
    expect(fallbackInfo).toBeUndefined()

    if (!('error' in parseResult)) {
      expect(parseResult.detectedFormat).toBe('DDM_PACKED')
    }
  })

  it('parses labeled input with its detected format hint by key', () => {
    const input = '{"lng": -79.982, "lat": 40.446}'
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      input,
      detectFormat(input),
      defaultUserSettings
    )

    expect(fallbackInfo).toBeUndefined()
    expect(parseResult).toMatchObject({
      detectedFormat: 'DD',
      order: 'lng,lat',
      decimal: { lat: 40.446, lng: -79.982 }
    })
  })

  it('falls back to the labeled values format when another is selected', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      `lat: 40° 26' 46" N, lng: 79° 58' 56" W`,
      'DD',
      defaultUserSettings
    )

    expect(fallbackInfo).toEqual({
      selectedFormat: 'DD',
      detectedFormat: 'DMS'
    })
    expect(parseResult).toMatchObject({ order: 'lat,lng' })
  })

  it('reports a format fallback while keeping map link coordinates in the defined order', () => {
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      'https://maps.apple.com/frame?center=31.1342%2C29.9794',
      'UTM',
      defaultUserSettings
    )
    expect(fallbackInfo).toEqual({
      selectedFormat: 'UTM',
      detectedFormat: 'DD'
    })
    expect(parseResult).toMatchObject({
      order: 'lat,lng',
      decimal: { lat: 31.1342, lng: 29.9794 }
    })
  })
})
