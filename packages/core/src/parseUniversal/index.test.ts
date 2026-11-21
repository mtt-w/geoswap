/**
 * Tests for the universal coordinate parser
 */

import { describe, expect, it } from 'vitest'

import { parseUniversal } from './index'
import { detectFormat } from './parsers/detectFormat'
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
    it('parses GEOREF full precision', () => {
      const result = parseUniversal('PGAM16281221')
      expect(result).not.toHaveProperty('error')
    })

    it('parses GEOREF minute precision', () => {
      const result = parseUniversal('PGAM1628')
      expect(result).not.toHaveProperty('error')
    })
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
