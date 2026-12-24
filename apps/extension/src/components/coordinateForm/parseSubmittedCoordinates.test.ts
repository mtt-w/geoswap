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

  it('keeps a lowercase south when submitting DMS', () => {
    const input = '31d08m03.12s 29d58m45.84e'
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      input,
      detectFormat(input),
      defaultUserSettings
    )
    expect(fallbackInfo).toBeUndefined()
    expect(parseResult).toMatchObject({
      detectedFormat: 'DMS',
      decimal: { lat: -31.1342, lng: 29.9794 }
    })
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
})
