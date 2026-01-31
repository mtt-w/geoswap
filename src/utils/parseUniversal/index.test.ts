/**
 * Tests for the universal coordinate parser
 */

import { describe, expect, it } from 'vitest'

import { parseUniversal } from './index'
import type { AmbiguousResult, ConversionOutput } from './types'

describe('parseUniversal', () => {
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

    it('rejects invalid geohash alphabet', () => {
      const result = parseUniversal('ailo') // Contains invalid chars
      expect(result).toHaveProperty('error')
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
        expect(result).toHaveProperty('utm')
        expect(result).toHaveProperty('mgrs')
        expect(result).toHaveProperty('usng')
        expect(result).toHaveProperty('maidenhead')
        expect(result).toHaveProperty('ecef')
        expect(result).toHaveProperty('geohash')
        expect(result).toHaveProperty('gars')
        expect(result).toHaveProperty('georef')
        expect(result).toHaveProperty('geojson')
        expect(result).toHaveProperty('wkt')
      }
    })

    it('respects precision options', () => {
      const result = parseUniversal('40.446123, -79.982456', { decimal: 3 })
      expect(result).not.toHaveProperty('error')
      if (!('error' in result) && !('interpretations' in result)) {
        expect(result.decimal.lat).toBe(40.446)
        expect(result.decimal.lng).toBe(-79.982)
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
