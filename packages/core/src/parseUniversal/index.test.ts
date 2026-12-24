/**
 * Tests for the universal coordinate parser
 */

import { describe, expect, it } from 'vitest'

import { convertCoordinate, parseUniversal } from './index'
import { detectFormat } from './parsers/detectFormat'
import { parseGEOREF } from './parsers/parseGEOREF'
import type { ConversionOutput } from './types'

describe('parseUniversal', () => {
  const expectParsed = (input: string, lat: number, lng: number) => {
    const result = parseUniversal(input)
    expect(result).not.toHaveProperty('error')
    if ('error' in result) return
    if ('interpretations' in result) {
      const matches = result.interpretations.some(
        (interpretation) =>
          Math.abs(interpretation.decimal.lat - lat) < 1e-6 &&
          Math.abs(interpretation.decimal.lng - lng) < 1e-6
      )
      expect(matches).toBe(true)
      return
    }
    expect(result.decimal.lat).toBeCloseTo(lat, 6)
    expect(result.decimal.lng).toBeCloseTo(lng, 6)
  }

  const getGeoJSONCoordinates = (result: ConversionOutput) =>
    result.geojson.type === 'Feature'
      ? result.geojson.geometry.coordinates
      : result.geojson.coordinates

  describe('Empty input', () => {
    it('returns error for empty string', () => {
      const result = parseUniversal('')
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('EMPTY_INPUT')
      }
    })
  })

  describe('DD format', () => {
    it('parses basic decimal degrees', () => {
      const result = parseUniversal('40.446, -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses decimal degrees with hemisphere letters', () => {
      const result = parseUniversal('40.446° N, 79.982° W')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses decimal degrees with leading direction', () => {
      const result = parseUniversal('N40.446 W79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('handles ambiguous coordinates', () => {
      const result = parseUniversal('25.22, 45.23')
      expect(result).toHaveProperty('interpretations')
      if ('interpretations' in result) {
        expect(result.interpretations).toHaveLength(2)
        expect(result.interpretations[0].order).toBe('lat,lng')
        expect(result.interpretations[1].order).toBe('lng,lat')
      }
    })

    it('handles ambiguous coordinates near polar UTM limits', () => {
      const result = parseUniversal('48.96252065, -83.05272009')
      expect(result).toHaveProperty('interpretations')
      if ('interpretations' in result) {
        expect(result.interpretations).toHaveLength(2)
      }
    })

    it('converts both ambiguous interpretations near the northern UTM limit', () => {
      const result = parseUniversal('9.485183 83.973')

      expect(result).toHaveProperty('interpretations')
      if ('interpretations' in result) {
        expect(result.interpretations).toHaveLength(2)
        expect(result.interpretations[1]).toMatchObject({
          order: 'lng,lat',
          decimal: { lat: 83.973, lng: 9.485183 },
          mgrs: '33X VP 35450 28171',
          usng: '33X VP 35450 28171'
        })
      }
    })

    it('parses with altitude', () => {
      const result = parseUniversal('40.446, -79.982, 250')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })

    it('returns error for out of range coordinates', () => {
      const result = parseUniversal('200, 300') // Both values invalid for lat, 200 also invalid for lng
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('OUT_OF_RANGE')
      }
    })
  })

  describe('Coordinate-parser parity (lat/lon examples)', () => {
    const baseLat = 40 + 7 / 60 + 22.8 / 3600
    const baseLng = -(74 + 7 / 60 + 22.8 / 3600)
    const baseLat23 = 40 + 7 / 60 + 23 / 3600
    const baseLng23 = -(74 + 7 / 60 + 23 / 3600)
    const dmLat = 40 + 7.38 / 60
    const dmLng = -(74 + 7.38 / 60)
    const packedLat = 40 + 25.0999 / 60
    const packedLng = -(74 + 38.4668 / 60)

    it('parses DD variants', () => {
      expectParsed('40.123, -74.123', 40.123, -74.123)
      expectParsed('40.123° N 74.123° W', 40.123, -74.123)
      expectParsed('40.123 -74.123', 40.123, -74.123)
      expectParsed('40.123°,-74.123°', 40.123, -74.123)
      expectParsed('40.123N74.123W', 40.123, -74.123)
      expectParsed('40.123N 74.123W', 40.123, -74.123)
    })

    it('parses DDM variant: symbols with sign', () => {
      expectParsed('40° 7.38’ , -74° 7.38’', dmLat, dmLng)
    })

    it('parses DDM variant: no minute symbol', () => {
      expectParsed('40° 7.38, -74° 7.38', dmLat, dmLng)
    })

    it('parses DDM variant: leading directions', () => {
      expectParsed('N 40 7.38 W 74 7.38', dmLat, dmLng)
    })

    it('parses DDM variant with altitude', () => {
      const result = parseUniversal('40° 7.38, -74° 7.38, 250m')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })

    it('parses DDM variant: packed', () => {
      expectParsed('4007.38N7407.38W', dmLat, dmLng)
    })

    it('parses DMS variant: symbols with direction', () => {
      expectParsed('40° 7´ 22.8" N 74° 7´ 22.8" W', baseLat, baseLng)
    })

    it('parses DMS variant: leading directions', () => {
      expectParsed('N40°7’22.8, W74°7’22.8"', baseLat, baseLng)
    })

    it('parses DMS variant: trailing directions', () => {
      expectParsed('40°7’22.8"N, 74°7’22.8"W', baseLat, baseLng)
    })

    it('parses DMS variant: signed without symbols', () => {
      expectParsed('40 7 22.8, -74 7 22.8', baseLat, baseLng)
    })

    it('parses DMS variant: colon separated', () => {
      expectParsed('40:7:22.8N 74:7:22.8W', baseLat, baseLng)
    })

    it('parses DMS variant: colon seconds', () => {
      expectParsed('40:7:23N,74:7:23W', baseLat23, baseLng23)
    })

    it('parses DMS variant: symbols no comma', () => {
      expectParsed('40°7’23"N 74°7’23"W', baseLat23, baseLng23)
    })

    it('parses DMS variant: signed longitude', () => {
      expectParsed('40°7’23" -74°7’23"', baseLat23, baseLng23)
    })

    it('parses DMS variant: degree letter', () => {
      expectParsed('40d 7’ 23" N 74d 7’ 23" W', baseLat23, baseLng23)
    })

    it('parses DMS variant with altitude', () => {
      const result = parseUniversal('40°7’22.8"N, 74°7’22.8"W 250m')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })

    it('parses DMS variant: packed', () => {
      const result = parseUniversal('400722.8N740722.8W', {
        overrideFormat: 'DMS'
      })
      expect(result).toHaveProperty('error')
    })

    it('parses packed DDM', () => {
      expectParsed('4025.0999N7438.4668W', packedLat, packedLng)
    })

    it('parses packed DDM with longitude first', () => {
      expectParsed('07438.4668W4025.0999N', packedLat, packedLng)
    })

    it('parses packed DDM with altitude', () => {
      const result = parseUniversal('4025.0999N7438.4668W 250m')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })

    it('parses packed DMS', () => {
      expectParsed('402505.994N743828.008W', packedLat, packedLng)
    })

    // Without a decimal point, these are all valid geohash characters.
    it.each([
      ['402646N0795856W', 'DMS_PACKED', 40.446111, -79.982222],
      ['402646n0795856w', 'DMS_PACKED', 40.446111, -79.982222],
      ['402646N795856W', 'DMS_PACKED', 40.446111, -79.982222],
      ['0795856W402646N', 'DMS_PACKED', 40.446111, -79.982222],
      ['N402646W0795856', 'DMS_PACKED', 40.446111, -79.982222],
      ['335208S1511233E', 'DMS_PACKED', -33.868889, 151.209167],
      ['900000N1800000E', 'DMS_PACKED', 90, 180],
      ['4026N07958W', 'DDM_PACKED', 40.433333, -79.966667],
      ['4026N7958W', 'DDM_PACKED', 40.433333, -79.966667],
      ['W07958N4026', 'DDM_PACKED', 40.433333, -79.966667]
    ])('reads %s as %s, not a geohash', (input, format, lat, lng) => {
      expect(detectFormat(input)).toBe(format)
      expectParsed(input, lat, lng)
    })

    it('reads back its own packed output', () => {
      for (const input of ['40.5, -120.25', '-33.5, 151.25', '0, 180']) {
        const result = parseUniversal(input)
        if ('error' in result || 'interpretations' in result) {
          throw new Error(`Expected one reading of ${input}`)
        }

        const { lat, lng } = result.decimal
        expectParsed(result.packedDms, lat, lng)
        expectParsed(result.packedDdm, lat, lng)
      }
    })

    it('parses packed DMS with longitude first', () => {
      expectParsed(
        '0402505.995E743828.007S',
        -74.64111305555556,
        40.41833194444444
      )
    })

    it('parses packed DMS with altitude', () => {
      const result = parseUniversal('402505.994N743828.008W 250m')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })
  })

  describe('Lat/Lon tokenizer behavior', () => {
    it('parses DD', () => {
      expectParsed('40.123, -74.123', 40.123, -74.123)
    })

    it('handles direction-first swapped DD inputs', () => {
      expectParsed('W74.123 N40.123', 40.123, -74.123)
      expectParsed('E74.123 S40.123', -40.123, 74.123)
    })

    it('parses DDM', () => {
      const dmLat = 40 + 7.38 / 60
      const dmLng = -(74 + 7.38 / 60)
      expectParsed('40° 7.38, -74° 7.38', dmLat, dmLng)
    })

    it('parses DMS', () => {
      const baseLat = 40 + 7 / 60 + 22.8 / 3600
      const baseLng = -(74 + 7 / 60 + 22.8 / 3600)
      expectParsed('40 7 22.8, -74 7 22.8', baseLat, baseLng)
    })

    it('parses packed DMS', () => {
      const packedLat = 40 + 25.0999 / 60
      const packedLng = -(74 + 38.4668 / 60)
      expectParsed('402505.994N743828.008W', packedLat, packedLng)
    })

    describe('Tokenizer improvements', () => {
      it('parses direction-first swapped DD variants', () => {
        expectParsed('W74.123 N40.123', 40.123, -74.123)
        expectParsed('W74.123, N40.123', 40.123, -74.123)
        expectParsed('W74.123N40.123', 40.123, -74.123)
        expectParsed('E74.123, S40.123', -40.123, 74.123)
        expectParsed('E74.123S40.123', -40.123, 74.123)
      })

      it('parses direction-first swapped DD with altitude', () => {
        const result = parseUniversal('W74.123 N40.123 250m')
        expect(result).not.toHaveProperty('error')
        if (!('error' in result) && !('interpretations' in result)) {
          expect(result.decimal.lat).toBeCloseTo(40.123, 6)
          expect(result.decimal.lng).toBeCloseTo(-74.123, 6)
          expect(result.decimal.altitude).toBe(250)
        }
      })

      it('parses direction-first swapped packed DDM', () => {
        const packedLat = 40 + 25.0999 / 60
        const packedLng = -(74 + 38.4668 / 60)
        expectParsed('W7438.4668N4025.0999', packedLat, packedLng)
      })

      it('parses direction-first swapped packed DDM with altitude', () => {
        const result = parseUniversal('E7438.4668S4025.0999 125m')
        expect(result).not.toHaveProperty('error')
        if (!('error' in result) && !('interpretations' in result)) {
          expect(result.decimal.lat).toBeCloseTo(-(40 + 25.0999 / 60), 6)
          expect(result.decimal.lng).toBeCloseTo(74 + 38.4668 / 60, 6)
          expect(result.decimal.altitude).toBe(125)
        }
      })

      it('parses direction-first swapped packed DMS', () => {
        const packedLat = 40 + 25.0999 / 60
        const packedLng = -(74 + 38.4668 / 60)
        expectParsed('W743828.008N402505.994', packedLat, packedLng)
      })

      it('parses direction-first swapped packed DMS with altitude', () => {
        const result = parseUniversal('E743828.008S402505.994 99m')
        expect(result).not.toHaveProperty('error')
        if (!('error' in result) && !('interpretations' in result)) {
          expect(result.decimal.lat).toBeCloseTo(-(40 + 25.0999 / 60), 6)
          expect(result.decimal.lng).toBeCloseTo(74 + 38.4668 / 60, 6)
          expect(result.decimal.altitude).toBe(99)
        }
      })
    })
  })

  describe('Separator handling', () => {
    it('parses with pipe separator', () => {
      const result = parseUniversal('40.446 | -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with forward slash separator', () => {
      const result = parseUniversal('40.446 / -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with backslash separator', () => {
      const result = parseUniversal('40.446 \\ -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with underscore separator', () => {
      const result = parseUniversal('40.446_-79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with multiple spaces', () => {
      const result = parseUniversal('40.446    -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with mixed separators', () => {
      const result = parseUniversal('40.446,| -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses with consecutive pipes', () => {
      const result = parseUniversal('40.446 || -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })
  })

  describe('DDM format', () => {
    it('parses degrees decimal minutes', () => {
      const result = parseUniversal("40° 26.767' N, 79° 58.933' W")
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses DDM without symbols', () => {
      const result = parseUniversal('40 26.767 N 79 58.933 W')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })
  })

  describe('DMS format', () => {
    it('parses degrees minutes seconds', () => {
      const result = parseUniversal('40° 26\' 46" N, 79° 58\' 56" W')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses DMS without symbols', () => {
      const result = parseUniversal('40 26 46 N 79 58 56 W')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses packed DMS format', () => {
      const result = parseUniversal('402646N 0795856W')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })
  })

  describe('UTM format', () => {
    it('converts longitude 180 to the same grid references as -180', () => {
      const east = parseUniversal('15 S, 180 E')
      const west = parseUniversal('15 S, 180 W')

      expect(east).not.toHaveProperty('error')
      expect(east).toMatchObject({
        utm: (west as ConversionOutput).utm,
        mgrs: (west as ConversionOutput).mgrs,
        usng: (west as ConversionOutput).usng
      })
    })

    it('parses UTM coordinates', () => {
      const result = parseUniversal('17 N 586329 4477758')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses UTM without decimals', () => {
      const result = parseUniversal('18 N 584419 4511486')
      expect(result).not.toHaveProperty('error')
    })

    it('parses UTM with a latitude band copied from GeoHack', () => {
      const result = parseUniversal('31U 452483 5411728')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.detectedFormat).toBe('UTM')
        expect(result.decimal.lat).toBeCloseTo(48.8567, 3)
        expect(result.decimal.lng).toBeCloseTo(2.3522, 3)
      }
    })

    it('keeps compact southern hemisphere UTM distinct from latitude band S', () => {
      const result = parseUniversal('56S 334368 6250948')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.detectedFormat).toBe('UTM')
        expect(result.decimal.lat).toBeLessThan(0)
      }
    })

    it('rejects UTM latitude bands that do not match the converted latitude', () => {
      const result = parseUniversal('31C 452483 5411728')
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('OUT_OF_RANGE')
      }
    })

    it.each([
      '17 N 589138.14 4477813.19 250',
      '17T 589138 4477813 250m',
      '17N 589138 4477813 -12.5 m'
    ])('rejects UTM with altitude as UTM: %s', (input) => {
      expect(detectFormat(input)).toBe('UTM')

      const result = parseUniversal(input)
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
        expect(result.error.message).toContain('UTM')
      }
    })

    it('does not blame altitude for non-UTM input when UTM is selected', () => {
      const result = parseUniversal('40 N 79 58 56', { overrideFormat: 'UTM' })
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).not.toBe('ALTITUDE_NOT_ALLOWED')
      }
    })

    it('rejects UTM with altitude when UTM is the selected format', () => {
      const result = parseUniversal('17 N 589138 4477813 250', {
        overrideFormat: 'UTM'
      })
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
      }
    })
  })

  describe('UPS format', () => {
    it('gives polar points UPS in the UTM output and polar MGRS', () => {
      expect(parseUniversal('85 N, 10 W')).toMatchObject({
        utm: 'Y 1903545.84mE 1452981.25mN',
        mgrs: 'Y ZB 03545 52981',
        usng: 'Y ZB 03545 52981'
      })
      expect(parseUniversal('81 S, 45 E')).toMatchObject({
        utm: 'B 2707948.88mE 2707948.88mN',
        mgrs: 'B KV 07948 07948',
        usng: 'B KV 07948 07948'
      })
    })

    it('keeps UTM up to 84°N and down to 80°S, and UPS past them', () => {
      expect(parseUniversal('84 N, 0.5 E')).toMatchObject({
        utm: expect.stringMatching(/^31N /),
        mgrs: expect.stringMatching(/^31X /)
      })
      expect(parseUniversal('84.0001 N, 0.5 E')).toMatchObject({
        utm: 'Z 2005818.13mE 1333308.81mN',
        mgrs: 'Z AA 05818 33308'
      })
      expect(parseUniversal('80 S, 0.5 W')).toMatchObject({
        utm: expect.stringMatching(/^30S /),
        mgrs: expect.stringMatching(/^30C /)
      })
      expect(parseUniversal('80.0001 S, 0.5 W')).toMatchObject({
        utm: 'A 1990287.89mE 3112897.58mN',
        mgrs: 'A ZZ 90287 12897'
      })
    })

    it('converts longitude 180 to the same polar grid references as -180', () => {
      for (const lat of ['85 N', '85 S']) {
        const east = parseUniversal(`${lat}, 180 E`) as ConversionOutput
        const west = parseUniversal(`${lat}, 180 W`) as ConversionOutput

        expect(east.utm).toMatch(/^[BZ] 2000000mE /)
        expect(east).toMatchObject({
          utm: west.utm,
          mgrs: west.mgrs,
          usng: west.usng
        })
      }
    })

    it('applies UTM precision to UPS and MGRS precision to polar MGRS', () => {
      expect(parseUniversal('90 N, 0 E', { utm: 0, mgrs: 4 })).toMatchObject({
        utm: 'Z 2000000mE 2000000mN',
        mgrs: 'Z AH 00 00',
        usng: 'Z AH 00 00'
      })
      expect(
        parseUniversal('90 S, 0 E', { utm: 3, padDecimals: true })
      ).toMatchObject({ utm: 'B 2000000.000mE 2000000.000mN' })
    })

    it.each([
      'Z 2106113.16mE 1398202.34mN',
      'Z 2106113.16 1398202.34',
      'z 2106113.16 me 1398202.34 mn',
      'Z2106113.16E, 1398202.34N'
    ])('parses UPS input as UTM: %s', (input) => {
      expect(detectFormat(input)).toBe('UTM')

      const result = parseUniversal(input)
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.detectedFormat).toBe('UTM')
        expect(result.decimal.lat).toBeCloseTo(84.5, 6)
        expect(result.decimal.lng).toBeCloseTo(10, 6)
        expect(result.utm).toBe('Z 2106113.16mE 1398202.34mN')
      }
    })

    it('parses UPS south of 80°S and west of 0°', () => {
      expectParsed('A 1292051.1214mE 2707948.8786mN', -81, -45)
    })

    it('parses UPS when UTM is the selected format', () => {
      const result = parseUniversal('Y 1903545.84mE 1452981.25mN', {
        overrideFormat: 'UTM'
      })
      expect(result).toMatchObject({ detectedFormat: 'UTM' })
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(85, 6)
        expect(result.decimal.lng).toBeCloseTo(-10, 6)
      }
    })

    it('rejects UPS easting and northing off the polar grid', () => {
      const result = parseUniversal('Z 3500000 2000000')
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('OUT_OF_RANGE')
      }
    })

    it.each(['Z 2106113 1398202 250', 'Z 2106113mE 1398202mN 12.5 m'])(
      'rejects UPS with altitude as UTM: %s',
      (input) => {
        expect(detectFormat(input)).toBe('UTM')

        const result = parseUniversal(input)
        expect(result).toHaveProperty('error')
        if ('error' in result) {
          expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
          expect(result.error.message).toContain('UPS')
        }
      }
    )
  })

  describe('MGRS format', () => {
    it('parses compact MGRS', () => {
      const result = parseUniversal('17TNE8632877758')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses spaced MGRS', () => {
      const result = parseUniversal('17T NE 86328 77758')
      expect(result).not.toHaveProperty('error')
    })

    it.each(['17T NE 8632 7775', '15SWC808 512'])(
      'keeps equal-length spaced digit runs as easting/northing: %s',
      (input) => {
        expect(parseUniversal(input)).not.toHaveProperty('error')
      }
    )

    it.each([
      '17TNE8632877758 250',
      '17T NE 86328 77758 250',
      '17T NE 86328 77758 250m',
      // Previously parsed "successfully" with the altitude merged into the grid digits
      '33TWN0000410000 100'
    ])('rejects MGRS with altitude: %s', (input) => {
      expect(detectFormat(input)).toBe('MGRS')

      const result = parseUniversal(input)
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
      }
    })
  })

  describe('Polar MGRS format', () => {
    it.each([
      ['ZAH0000000000', 90, 0],
      ['Z AH 00000 00000', 90, 0],
      ['BAN0000000000', -90, 0],
      ['b an 00000 00000', -90, 0]
    ])('parses the pole %s', (input, lat, lng) => {
      expect(detectFormat(input)).toBe('MGRS')
      expectParsed(input, lat, lng)
    })

    it.each([
      ['Y ZB 03545 52981', 85, -10],
      ['ZAK0048477601', 87.5, 179.9],
      ['A ZG 99030 44543', -85, -179.9]
    ])('parses %s to within a metre', (input, lat, lng) => {
      const result = parseUniversal(input)
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.detectedFormat).toBe('MGRS')
        expect(result.decimal.lat).toBeCloseTo(lat, 4)
        expect(result.decimal.lng).toBeCloseTo(lng, 3)
        expect(result.mgrs.replace(/\s/g, '')).toBe(input.replace(/\s/g, ''))
      }
    })

    it('parses polar MGRS when USNG is the selected format', () => {
      const result = parseUniversal('Y ZB 03545 52981', {
        overrideFormat: 'USNG'
      })
      expect(result).toMatchObject({
        detectedFormat: 'USNG',
        usng: 'Y ZB 03545 52981'
      })
    })

    it('rejects polar MGRS with altitude', () => {
      expect(detectFormat('Z AH 00000 00000 250')).toBe('MGRS')

      const result = parseUniversal('ZAH0000000000 250m')
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
      }
    })

    it('does not read letters outside the polar grid as MGRS', () => {
      expect(detectFormat('YAH0000000000')).not.toBe('MGRS')
    })
  })

  describe('USNG format', () => {
    it('parses USNG format', () => {
      const result = parseUniversal('17T NE 86328 77758')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('rejects USNG with altitude when USNG is the selected format', () => {
      const result = parseUniversal('17T NE 86328 77758 250', {
        overrideFormat: 'USNG'
      })
      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.code).toBe('ALTITUDE_NOT_ALLOWED')
      }
    })
  })

  describe('Maidenhead format', () => {
    it('parses 6-character Maidenhead', () => {
      const result = parseUniversal('FN00aa')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeGreaterThan(-90)
        expect(result.decimal.lat).toBeLessThan(90)
        expect(result.decimal.lng).toBeGreaterThan(-180)
        expect(result.decimal.lng).toBeLessThan(180)
      }
    })

    it('parses 10-character Maidenhead', () => {
      const result = parseUniversal('FN00aa12bc')
      expect(result).not.toHaveProperty('error')
    })

    it('parses 12-character Maidenhead', () => {
      const result = parseUniversal('FN00aa12bc34')
      expect(result).not.toHaveProperty('error')
    })

    it('parses 14-character Maidenhead', () => {
      const result = parseUniversal('FN00aa12bc34de')
      expect(result).not.toHaveProperty('error')
    })
  })

  describe('Geohash format', () => {
    it('parses geohash', () => {
      const result = parseUniversal('dr5ru7k28f')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeGreaterThan(-90)
        expect(result.decimal.lat).toBeLessThan(90)
        expect(result.decimal.lng).toBeGreaterThan(-180)
        expect(result.decimal.lng).toBeLessThan(180)
      }
    })

    it('parses 15-character geohash', () => {
      const result = parseUniversal('dr5ru7k28f9znnx')
      expect(result).not.toHaveProperty('error')
    })

    it.each([
      ['4026n99958w', 'longitude over 180°'],
      ['9126n07958w', 'latitude over 90°'],
      ['4076n07958w', 'minutes over 59'],
      ['402699n0795856w', 'seconds over 59'],
      ['4026n0795856w', 'seconds on one side only'],
      ['4026n07958s', 'two latitudes']
    ])('keeps %s as a geohash: %s', (input) => {
      expect(detectFormat(input)).toBe('Geohash')
    })

    it('rejects invalid geohash alphabet', () => {
      const result = parseUniversal('ailo') // Contains invalid chars
      expect(result).toHaveProperty('error')
    })
  })

  describe('Plus Code format', () => {
    it('parses full Open Location Code / Plus Code', () => {
      const result = parseUniversal('7FG49QCJ+2V')

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.detectedFormat).toBe('PlusCode')
        expect(result.decimal.lat).toBeCloseTo(20.3700625, 6)
        expect(result.decimal.lng).toBeCloseTo(2.7821875, 5)
      }
    })

    it('generates standard Plus Code output', () => {
      const result = parseUniversal('20.3700625N 2.7821875E')

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.plusCode).toBe('7FG49QCJ+2V')
      }
    })

    it('supports extra Plus Code output precision', () => {
      const result = parseUniversal('20.3701125N 2.782234375E', {
        plusCode: 11
      })

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.plusCode).toBe('7FG49QCJ+2VX')
      }
    })

    it('rejects short Plus Codes without a reference location', () => {
      const result = parseUniversal('9QCJ+2V', {
        overrideFormat: 'PlusCode'
      })

      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.message).toContain('reference location')
      }
    })

    it('detects short Plus Codes while keeping parse-time reference validation', () => {
      expect(detectFormat('9QCJ+2V')).toBe('PlusCode')

      const result = parseUniversal('9QCJ+2V')

      expect(result).toHaveProperty('error')
      if ('error' in result) {
        expect(result.error.message).toContain('reference location')
      }
    })
  })

  describe('ECEF format', () => {
    it('parses ECEF with spaces', () => {
      // ECEF for approximately 40.446°N, 79.982°W (sea level)
      const result = parseUniversal('845560.23 -4786616.49 4115798.39')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses ECEF with commas', () => {
      const result = parseUniversal('845560.23, -4786616.49, 4115798.39')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 2)
      }
    })

    it('parses ECEF with negative values', () => {
      // ECEF for approximately 40.446°S, 79.982°E
      const result = parseUniversal('845560.23 4786616.49 -4115798.39')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(-40.446, 2)
        expect(result.decimal.lng).toBeCloseTo(79.982, 2)
      }
    })

    it('converts back to ECEF accurately', () => {
      const input = '845560.23 -4786616.49 4115798.39'
      const result = parseUniversal(input)
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        // Check round-trip accuracy (within 1 meter)
        expect(result.ecef.x).toBeCloseTo(845560.23, 0)
        expect(result.ecef.y).toBeCloseTo(-4786616.49, 0)
        expect(result.ecef.z).toBeCloseTo(4115798.39, 0)
      }
    })

    it('does not confuse small three-number inputs with ECEF', () => {
      // Small numbers (< 1 million) should be parsed as lat,lng,altitude (DD format)
      const result = parseUniversal('40.446, -79.982, 250')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
        expect(result.decimal.altitude).toBe(250)
      }
    })
  })

  describe('GARS format', () => {
    it('parses GARS with full precision', () => {
      const result = parseUniversal('213LX17')
      expect(result).not.toHaveProperty('error')
    })

    it('parses GARS base cell', () => {
      const result = parseUniversal('213LX')
      expect(result).not.toHaveProperty('error')
    })

    it('detects lowercase and mixed-case GARS inputs', () => {
      expect(detectFormat('210lv22')).toBe('GARS')
      expect(detectFormat('210Lv22')).toBe('GARS')
    })

    it('parses lowercase and mixed-case GARS inputs', () => {
      const lowercaseResult = parseUniversal('210lv22')
      const mixedCaseResult = parseUniversal('210Lv22')

      expect(lowercaseResult).not.toHaveProperty('error')
      expect(mixedCaseResult).not.toHaveProperty('error')

      if (
        !('error' in lowercaseResult) &&
        !('interpretations' in lowercaseResult)
      ) {
        expect(lowercaseResult.detectedFormat).toBe('GARS')
      }
      if (
        !('error' in mixedCaseResult) &&
        !('interpretations' in mixedCaseResult)
      ) {
        expect(mixedCaseResult.detectedFormat).toBe('GARS')
      }
    })
  })

  describe('GEOREF format', () => {
    // GeographicLib 2.3 Georef::Forward (prec 2/3/4) and Reverse with
    // centerp=true for whole minutes and false for fractional minutes.
    // Use -180 for both representations of the antimeridian.
    it.each([
      [4, 'NGAA1507', 1 / 60, 0.25833333333333336],
      [6, 'NGAA150075', 1 / 600, 0.25],
      [8, 'NGAA15000750', 1 / 6000, 0.25]
    ] as const)('uses %i digits for %s', (georef, code, size, lng) => {
      const input = '0.125° N, 0.25° E'
      expect(parseUniversal(input, { georef })).toMatchObject({ georef: code })
      expect(convertCoordinate(input, 'GEOREF', { georef })).toMatchObject({
        value: code
      })
      expect(detectFormat(code)).toBe('GEOREF')

      const point = parseGEOREF(code)
      expect(point).toEqual({ lat: 0.125, lng })
      if ('error' in point) return
      const offset = georef === 4 ? size / 2 : 0
      const west = point.lng - offset
      const south = point.lat - offset
      expect(0.25).toBeGreaterThanOrEqual(west)
      expect(0.25).toBeLessThan(west + size)
      expect(0.125).toBeGreaterThanOrEqual(south)
      expect(0.125).toBeLessThan(south + size)
    })

    it.each([
      ['PGAM1628', 11.475, 15.275],
      ['PGAM16281221', 11.2035, 15.271333333333333],
      ['mkpg 1200 0400', 51.06666666666667, -1.8],
      ['YDBM125078', -33.87, 151.20833333333334],
      ['JDBL37102377', -34.603833333333334, -58.38166666666667],
      ['ZMQQ59995999', 89.99983333333333, 179.99983333333333],
      ['AAAA00000000', -90, -180],
      // A valid code in its own right, even though older versions emitted
      // it for 0.125 N, 0.25 E.
      ['NGAA15070050', 0.008333333333333333, 0.25116666666666665]
    ] as const)('decodes %s', (input, lat, lng) => {
      expect(parseUniversal(input, { decimal: 12 })).toMatchObject({
        detectedFormat: 'GEOREF',
        decimal: { lat: expect.closeTo(lat, 10), lng: expect.closeTo(lng, 10) }
      })
    })

    it.each([
      [0.125, 0.25, 'NGAA15000750'],
      [51.5074, -0.1278, 'MKQG52333044'],
      [-33.8688, 151.2093, 'YDBM12550787'],
      [-34.6037, -58.3816, 'JDBL37102377'],
      [0.004499999999999999, 0.008999999999999998, 'NGAA00530026'],
      [0.0045, 0.009, 'NGAA00540027'],
      [-0.000001, -0.000001, 'MFQQ59995999'],
      [0, 0, 'NGAA00000000'],
      [0.999999, 0.999999, 'NGAA59995999'],
      [1, 1, 'NGBB00000000'],
      [14.999999, 14.999999, 'NGQQ59995999'],
      [15, 15, 'PHAA00000000'],
      [89.99999999999999, 179.99999999999997, 'ZMQQ59995999'],
      [90, 0, 'NMAQ00005999'],
      [-90, 0, 'NAAA00000000'],
      [0, -180, 'AGAA00000000'],
      [0, 180, 'AGAA00000000']
    ] as const)(
      'formats %s, %s at hundredth minutes by default',
      (lat, lng, value) => {
        const input = `lat: ${lat}, lng: ${lng}`
        expect(convertCoordinate(input, 'GEOREF')).toMatchObject({ value })
      }
    )

    it.each([
      'NGAA6000',
      'NGAA0060',
      'NGAA600000',
      'NGAA000600',
      'NGAA60000000',
      'NGAA00009999'
    ])('rejects out-of-range minutes in %s', (input) => {
      expect(parseUniversal(input)).toMatchObject({
        error: { code: 'OUT_OF_RANGE' }
      })
    })

    it.each([
      'IGAA0000',
      'OGAA0000',
      'NNAA0000',
      'NGRA0000',
      'NGAR0000',
      'NGIA0000',
      'NGAO0000',
      'NGAA',
      'NGAA00',
      'NGAA000',
      'NGAA00000',
      'NGAA0000000',
      'NGAA000000000',
      'NGAA0000000000',
      'NGAA00X0',
      'GJQF4500030000'
    ])('rejects invalid GEOREF letters or digits in %s', (input) => {
      const result = parseUniversal(input, { overrideFormat: 'GEOREF' })
      expect(result).toMatchObject({ error: { code: 'INVALID_FORMAT' } })
    })

    it.each(['GJQF12345', 'GJQF1234567'])(
      'rejects odd GEOREF digit counts before geohash fallback for %s',
      (input) => {
        expect(parseUniversal(input)).toMatchObject({
          error: { code: 'INVALID_FORMAT' }
        })
      }
    )
  })

  describe('GeoJSON format', () => {
    it('parses GeoJSON Point', () => {
      const result = parseUniversal(
        '{"type":"Point","coordinates":[-79.982,40.446]}'
      )
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses GeoJSON Point with altitude', () => {
      const result = parseUniversal(
        '{"type":"Point","coordinates":[-79.982,40.446,250]}'
      )
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })

    it('parses GeoJSON Feature Point', () => {
      const result = parseUniversal(
        '{"type":"Feature","geometry":{"type":"Point","coordinates":[-79.982,40.446]},"properties":{}}'
      )
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('rejects non-Point GeoJSON', () => {
      const result = parseUniversal(
        '{"type":"LineString","coordinates":[[-79.982,40.446]]}'
      )
      expect(result).toHaveProperty('error')
    })
  })

  describe('WKT format', () => {
    it('parses WKT Point', () => {
      const result = parseUniversal('POINT(-79.982 40.446)')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBeCloseTo(40.446, 3)
        expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
      }
    })

    it('parses WKT Point Z with altitude', () => {
      const result = parseUniversal('POINT Z (-79.982 40.446 250)')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBe(250)
      }
    })
  })

  describe('Output formats', () => {
    it('generates all output formats', () => {
      const result = parseUniversal('40.446, -79.982')
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result).toHaveProperty('decimal')
        expect(result).toHaveProperty('ddm')
        expect(result).toHaveProperty('dms')
        expect(result).toHaveProperty('packedDdm')
        expect(result).toHaveProperty('packedDms')
        expect(result).toHaveProperty('utm')
        expect(result).toHaveProperty('mgrs')
        expect(result).toHaveProperty('usng')
        expect(result).toHaveProperty('maidenhead')
        expect(result).toHaveProperty('ecef')
        expect(result).toHaveProperty('geohash')
        expect(result).toHaveProperty('plusCode')
        expect(result).toHaveProperty('gars')
        expect(result).toHaveProperty('georef')
        expect(result).toHaveProperty('geojson')
        expect(result).toHaveProperty('wkt')
      }
    })

    it('carries minutes and seconds that round up to 60', () => {
      expect(parseUniversal('84.49999998 N, 9.9999999 E')).toMatchObject({
        ddm: { lat: "84° 30' N", lng: "10° 0' E" },
        dms: { lat: `84° 30' 0" N`, lng: `10° 0' 0" E` },
        packedDdm: '8430N01000E',
        packedDms: '843000N0100000E'
      })
    })

    it('carries into the next degree up to 180', () => {
      expect(parseUniversal('0 N, 179.99999999 W')).toMatchObject({
        ddm: { lng: "180° 0' W" },
        dms: { lng: `180° 0' 0" W` },
        packedDdm: '0000N18000W',
        packedDms: '000000N1800000W'
      })
    })

    it('carries at the requested precision', () => {
      // 40° 26' 59.6" N
      const input = '40.449888889 N, 79 W'

      expect(parseUniversal(input, { dms: 0 })).toMatchObject({
        dms: { lat: `40° 27' 0" N` },
        packedDms: '402700N0790000W'
      })
      expect(parseUniversal(input, { dms: 1 })).toMatchObject({
        dms: { lat: `40° 26' 59.6" N` }
      })
      expect(
        parseUniversal('9.9999999 N, 9.9999999 E', {
          ddm: 3,
          padDecimals: true
        })
      ).toMatchObject({
        ddm: { lat: "10° 0.000' N", lng: "10° 0.000' E" },
        packedDdm: '1000.000N01000.000E'
      })
    })

    it('respects precision options', () => {
      const result = parseUniversal('40.446123, -79.982456', {
        decimal: 3,
        ddm: 1,
        dms: 0,
        geohash: 15,
        plusCode: 11,
        maidenhead: 14,
        mgrs: 8,
        utm: 1
      })
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBe(40.446)
        expect(result.decimal.lng).toBe(-79.982)
        expect(result.ddm.lat).toMatch(/\d+\.\d' N$/)
        expect(result.dms.lat).toMatch(/\d+" N$/)
        expect(result.geohash).toHaveLength(15)
        expect(result.plusCode.replace('+', '')).toHaveLength(11)
        expect(result.maidenhead).toHaveLength(14)
        expect(result.mgrs.replace(/^\d{1,2}[C-X][A-Z]{2}/, '')).toHaveLength(8)
        expect(result.utm).toMatch(/\.\d /)
      }
    })

    it('supports 4-character Maidenhead output precision', () => {
      const result = parseUniversal('40.446123, -79.982456', {
        maidenhead: 4
      })

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.maidenhead).toHaveLength(4)
      }
    })

    it('supports 14-character Maidenhead output precision', () => {
      const result = parseUniversal('40.446123, -79.982456', {
        maidenhead: 14
      })

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.maidenhead).toHaveLength(14)
      }
    })

    it('trims or pads formatted decimal values based on padDecimals', () => {
      const trimmed = parseUniversal('40.5, -79.25', {
        ddm: 3,
        dms: 3,
        padDecimals: false,
        utm: 1
      })
      const padded = parseUniversal('40.5, -79.25', {
        ddm: 3,
        dms: 3,
        padDecimals: true,
        utm: 1
      })

      expect(trimmed).not.toHaveProperty('error')
      expect(padded).not.toHaveProperty('error')
      if (
        !('error' in trimmed) &&
        !('interpretations' in trimmed) &&
        !('error' in padded) &&
        !('interpretations' in padded)
      ) {
        expect(trimmed.ddm.lat).toContain("30' N")
        expect(padded.ddm.lat).toContain("30.000' N")
        expect(trimmed.dms.lat).toContain('0" N')
        expect(padded.dms.lat).toContain('0.000" N')
      }
    })

    it('strips DD altitude from altitude-aware outputs when disabled', () => {
      const result = parseUniversal('40.446, -79.982, 250', {
        preserveAltitude: false
      })
      const zeroAltitudeResult = parseUniversal('40.446, -79.982')

      expect(result).not.toHaveProperty('error')
      expect(zeroAltitudeResult).not.toHaveProperty('error')
      if (
        !('error' in result) &&
        !('interpretations' in result) &&
        !('error' in zeroAltitudeResult) &&
        !('interpretations' in zeroAltitudeResult)
      ) {
        expect(result.decimal.altitude).toBeUndefined()
        expect(result.wkt).toBe('POINT (-79.982 40.446)')
        expect(getGeoJSONCoordinates(result)).toHaveLength(2)
        expect(result.ecef.x).toBeCloseTo(zeroAltitudeResult.ecef.x, 6)
        expect(result.ecef.y).toBeCloseTo(zeroAltitudeResult.ecef.y, 6)
        expect(result.ecef.z).toBeCloseTo(zeroAltitudeResult.ecef.z, 6)
      }
    })

    it('strips ambiguous DD altitude when disabled', () => {
      const result = parseUniversal('23, 55, 122', {
        preserveAltitude: false
      })

      expect(result).toHaveProperty('interpretations')
      if ('interpretations' in result) {
        result.interpretations.forEach((interpretation) => {
          expect(interpretation.decimal.altitude).toBeUndefined()
          expect(interpretation.wkt).not.toContain('POINT Z')
        })
      }
    })

    it('strips GeoJSON altitude when disabled', () => {
      const result = parseUniversal(
        '{"type":"Point","coordinates":[-79.982,40.446,250]}',
        { preserveAltitude: false }
      )

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBeUndefined()
        expect(getGeoJSONCoordinates(result)).toHaveLength(2)
      }
    })

    it('strips WKT altitude when disabled', () => {
      const result = parseUniversal('POINT Z (-79.982 40.446 250)', {
        preserveAltitude: false
      })

      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.altitude).toBeUndefined()
        expect(result.wkt).toBe('POINT (-79.982 40.446)')
      }
    })
  })

  describe('Unicode normalization', () => {
    it('handles Unicode degree symbols', () => {
      const result = parseUniversal('40˚26′46″N 79˚58′56″W') // Alternative Unicode symbols
      expect(result).not.toHaveProperty('error')
    })
  })

  describe('Round-trip accuracy', () => {
    it('maintains accuracy through DD round-trip', () => {
      const input = '40.446, -79.982'
      const result = parseUniversal(input)
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        const roundTrip = parseUniversal(
          `${result.decimal.lat}, ${result.decimal.lng}`
        )
        expect(roundTrip).not.toHaveProperty('error')
        if (!('error' in roundTrip) && !('interpretations' in roundTrip)) {
          expect(roundTrip.decimal.lat).toBeCloseTo(40.446, 5)
          expect(roundTrip.decimal.lng).toBeCloseTo(-79.982, 5)
        }
      }
    })
  })
})

describe('Labeled lat/lng input', () => {
  const pittsburgh = { lat: 40.446, lng: -79.982 }

  it.each([
    ['lat: 40.446 lng: -79.982', 'lat,lng'],
    ['lat: 40.446, lng: -79.982', 'lat,lng'],
    ['lng: -79.982  lat: 40.446', 'lng,lat'],
    ['lat: 40.446 long: -79.982', 'lat,lng'],
    ['lat: 40.446 longitude: -79.982', 'lat,lng'],
    ['latitude: 40.446 longitude: -79.982', 'lat,lng'],
    ['lat 40.446 lng -79.982', 'lat,lng'],
    ['LAT: 40.446 LON: -79.982', 'lat,lng'],
    ['Lat = 40.446, Lng = -79.982', 'lat,lng'],
    ['lat=40.446&lon=-79.982', 'lat,lng'],
    ['{lng: -79.982, lat: 40.446}', 'lng,lat'],
    ["'{lng: -79.982, lat: 40.446}'", 'lng,lat'],
    ["{'lng': -79.982, 'lat': 40.446}", 'lng,lat'],
    ["{'lng': '-79.982', 'lat': '40.446'}", 'lng,lat'],
    ['{"lat": 40.446, "lng": -79.982}', 'lat,lng'],
    ['{"latitude": "40.446", "longitude": "-79.982"}', 'lat,lng'],
    ['"lat": "40.446", "lng": "-79.982"', 'lat,lng']
  ] as const)('uses the keys in %s', (input, order) => {
    expect(parseUniversal(input)).toMatchObject({
      detectedFormat: 'DD',
      order,
      decimal: pittsburgh
    })
    expect(detectFormat(input)).toBe('DD')
  })

  it('takes latitude from the key even when the values look swapped', () => {
    expect(parseUniversal('lat: -79.982 lng: 40.446')).toMatchObject({
      detectedFormat: 'DD',
      order: 'lat,lng',
      decimal: { lat: -79.982, lng: 40.446 }
    })
  })

  it('never returns both orders', () => {
    const result = parseUniversal('lat: 40.5, lng: 50.25')

    expect(result).not.toHaveProperty('interpretations')
    expect(result).toMatchObject({
      detectedFormat: 'DD',
      order: 'lat,lng',
      decimal: { lat: 40.5, lng: 50.25 }
    })
  })

  it.each([
    [`lat: 40° 26.767' N, lng: 79° 58.933' W`, 'DDM'],
    [`lat: 40 26.767, lng: -79 58.933`, 'DDM'],
    [`lat: 40° 26' 46" N, lng: 79° 58' 56" W`, 'DMS'],
    [`{"lat": "N 40 26 46", "lng": "W 79 58 56"}`, 'DMS'],
    ['lat: 4026.767N lng: 07958.933W', 'DDM_PACKED'],
    ['lat: 402646N lng: 0795856W', 'DMS_PACKED']
  ] as const)('reads %s as %s', (input, format) => {
    const result = parseUniversal(input)

    expect(result).toMatchObject({ detectedFormat: format, order: 'lat,lng' })
    expect(detectFormat(input)).toBe(format)
    if (!('decimal' in result)) throw new Error('Expected a single result')
    expect(result.decimal.lat).toBeCloseTo(40.446, 3)
    expect(result.decimal.lng).toBeCloseTo(-79.982, 3)
  })

  it('lets a direction letter win over a minus sign', () => {
    expect(parseUniversal('lat: -40.5 N, lng: 79.5 W')).toMatchObject({
      decimal: { lat: 40.5, lng: -79.5 }
    })
  })

  it.each([
    ['lat: 40.446, lng: -79.982, alt: 250', 250],
    ['lat: 40.446 lng: -79.982 altitude: -12.5', -12.5],
    ['{"lat": 40.446, "lng": -79.982, "elevation": "250 m"}', 250]
  ])('reads the altitude in %s', (input, altitude) => {
    expect(parseUniversal(input)).toMatchObject({
      decimal: { ...pittsburgh, altitude }
    })
  })

  it.each([
    ['lat: 40.446 lat: -79.982', 'a repeated latitude'],
    ['lng: 40.446 lon: -79.982', 'a repeated longitude'],
    ['lat: 40.446', 'a missing longitude'],
    ['lat: 40.5 E, lng: 79.5 W', 'a latitude with an E/W letter'],
    ['lat: 40.5 N, lng: 79.5 N', 'a longitude with an N/S letter'],
    [`lat: 40.5, lng: 79° 30' W`, 'mixed value formats'],
    ['lat: abc, lng: -79.982', 'a value that is not a coordinate'],
    ['lat: 40.446, lng: -79.982, alt: high', 'an unreadable altitude'],
    ['{"lat": 40.446, "lng": -79.982, "name": "x"}', 'an extra key']
  ])('rejects %s (%s)', (input) => {
    expect(parseUniversal(input)).toMatchObject({
      error: { code: 'INVALID_FORMAT' }
    })
    expect(detectFormat(input)).toBe('Unknown')
  })

  it('reports values outside latitude and longitude limits', () => {
    expect(parseUniversal('lat: 95 lng: 10')).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
    expect(parseUniversal('lat: 10 lng: 190')).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
    expect(detectFormat('lat: 95 lng: 10')).toBe('DD')
  })

  it('honors an overrideFormat that matches the values only', () => {
    const input = 'lat: 40.446, lng: -79.982'

    expect(parseUniversal(input, { overrideFormat: 'DD' })).toMatchObject({
      detectedFormat: 'DD',
      order: 'lat,lng',
      decimal: pittsburgh
    })
    expect(parseUniversal(input, { overrideFormat: 'DMS' })).toMatchObject({
      error: { code: 'INVALID_FORMAT' }
    })
  })

  it('leaves GeoJSON and unlabeled input alone', () => {
    const geojson = '{"type":"Point","coordinates":[-79.982,40.446]}'

    expect(detectFormat(geojson)).toBe('GeoJSON')
    expect(parseUniversal(geojson)).toMatchObject({
      detectedFormat: 'GeoJSON',
      order: 'lng,lat',
      decimal: pittsburgh
    })
    expect(parseUniversal('40.446, -79.982')).toHaveProperty('interpretations')
  })
})

describe('convertCoordinate', () => {
  const dmsInput = `40° 26' 46" N 79° 58' 56" W`

  const parseSingle = (input: string) => {
    const result = parseUniversal(input)
    if ('error' in result || 'interpretations' in result) {
      throw new Error(`Expected a single interpretation for ${input}`)
    }
    return result
  }

  it('converts DMS input to decimal degrees', () => {
    expect(convertCoordinate(dmsInput, 'DD')).toEqual({
      detectedFormat: 'DMS',
      order: 'lat,lng',
      value: '40.446111, -79.982222'
    })
  })

  it('matches the conversion sheet for each string output', () => {
    const input = '40.446111 N, 79.982222 W'
    const parsed = parseSingle(input)

    expect(convertCoordinate(input, 'DDM')).toMatchObject({
      value: `${parsed.ddm.lat}, ${parsed.ddm.lng}`
    })
    expect(convertCoordinate(input, 'DMS')).toMatchObject({
      value: `${parsed.dms.lat}, ${parsed.dms.lng}`
    })
    expect(convertCoordinate(input, 'DDM_PACKED')).toMatchObject({
      value: parsed.packedDdm
    })
    expect(convertCoordinate(input, 'DMS_PACKED')).toMatchObject({
      value: parsed.packedDms
    })
    expect(convertCoordinate(input, 'UTM')).toMatchObject({
      value: parsed.utm
    })
    expect(convertCoordinate(input, 'MGRS')).toMatchObject({
      value: parsed.mgrs
    })
    expect(convertCoordinate(input, 'USNG')).toMatchObject({
      value: parsed.usng
    })
    expect(convertCoordinate(input, 'Maidenhead')).toMatchObject({
      value: parsed.maidenhead
    })
    expect(convertCoordinate(input, 'Geohash')).toMatchObject({
      value: parsed.geohash
    })
    expect(convertCoordinate(input, 'PlusCode')).toMatchObject({
      value: parsed.plusCode
    })
    expect(convertCoordinate(input, 'GARS')).toMatchObject({
      value: parsed.gars
    })
    expect(convertCoordinate(input, 'GEOREF')).toMatchObject({
      value: parsed.georef
    })
    expect(convertCoordinate(input, 'WKT')).toMatchObject({
      value: parsed.wkt
    })
    expect(convertCoordinate(input, 'GeoJSON')).toMatchObject({
      value: JSON.stringify(parsed.geojson)
    })
  })

  it('formats ECEF axes with ECEF precision', () => {
    expect(convertCoordinate('0 N, 0 E', 'ECEF', { ecef: 1 })).toMatchObject({
      value: '6378137, 0, 0'
    })
  })

  it('round-trips between non-DD formats', () => {
    const mgrs = convertCoordinate(dmsInput, 'MGRS')
    if (!('value' in mgrs)) throw new Error('Expected MGRS value')

    expect(convertCoordinate(mgrs.value, 'DD', { decimal: 4 })).toEqual({
      detectedFormat: 'MGRS',
      order: undefined,
      value: '40.4461, -79.9822'
    })
  })

  it('applies precision options', () => {
    expect(
      convertCoordinate('40.5 N, 79.5 W', 'DD', {
        decimal: 3,
        padDecimals: true
      })
    ).toMatchObject({ value: '40.500, -79.500' })
    expect(
      convertCoordinate(dmsInput, 'Geohash', { geohash: 5 })
    ).toMatchObject({ value: 'dppn5' })
  })

  it('includes altitude in DD output unless preserveAltitude is false', () => {
    const input = '40.5 N, 79.5 W, 250'

    expect(convertCoordinate(input, 'DD')).toMatchObject({
      value: '40.5, -79.5, 250'
    })
    expect(
      convertCoordinate(input, 'DD', { preserveAltitude: false })
    ).toMatchObject({ value: '40.5, -79.5' })
  })

  it('returns both interpretations for ambiguous DD input', () => {
    expect(convertCoordinate('40.5, 50.25', 'DMS', { dms: 0 })).toEqual({
      detectedFormat: 'DD',
      interpretations: [
        {
          detectedFormat: 'DD',
          order: 'lat,lng',
          value: `40° 30' 0" N, 50° 15' 0" E`
        },
        {
          detectedFormat: 'DD',
          order: 'lng,lat',
          value: `50° 15' 0" N, 40° 30' 0" E`
        }
      ]
    })
  })

  it('uses the keys of labeled input', () => {
    expect(convertCoordinate('{"lng": -79.982, "lat": 40.446}', 'DD')).toEqual({
      detectedFormat: 'DD',
      order: 'lng,lat',
      value: '40.446, -79.982'
    })
  })

  it('gives polar points UPS and polar MGRS, as parseUniversal does', () => {
    expect(convertCoordinate('85 N, 10 E', 'UTM')).toEqual({
      detectedFormat: 'DD',
      order: 'lat,lng',
      value: 'Z 2096454.16mE 1452981.25mN'
    })

    const ambiguous = convertCoordinate('85, 10', 'MGRS')
    if (!('interpretations' in ambiguous)) {
      throw new Error('Expected both interpretations')
    }
    expect(ambiguous.interpretations[0].value).toBe('Z AB 96454 52981')
    expect(ambiguous.interpretations[1].value).toMatch(/^45P /)
    expect(convertCoordinate('85, 10', 'USNG')).toEqual(
      expect.objectContaining({
        interpretations: [
          expect.objectContaining({ value: 'Z AB 96454 52981' }),
          expect.anything()
        ]
      })
    )
  })

  it('passes through parse errors', () => {
    expect(convertCoordinate('', 'DD')).toEqual({
      error: { code: 'EMPTY_INPUT', message: 'No input provided' }
    })
    expect(convertCoordinate('lat: 95, lng: 10', 'DD')).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
    expect(convertCoordinate('not a coordinate', 'DD')).toHaveProperty('error')
  })
})
