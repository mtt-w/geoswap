/**
 * Tests for the universal coordinate parser
 */

import { describe, expect, it } from 'vitest'

import { parseUniversal } from './index'
import type { AmbiguousResult, ConversionOutput } from './types'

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

  const expectParsedWithTokens = (input: string, lat: number, lng: number) => {
    const result = parseUniversal(input, { useTokenParser: true })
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

  const expectRegexDoesNotMatch = (input: string, lat: number, lng: number) => {
    const result = parseUniversal(input)
    if ('error' in result) return

    if ('interpretations' in result) {
      const hasMatch = result.interpretations.some(
        (interpretation) =>
          Math.abs(interpretation.decimal.lat - lat) < 1e-6 &&
          Math.abs(interpretation.decimal.lng - lng) < 1e-6
      )
      expect(hasMatch).toBe(false)
      return
    }

    const hasMatch =
      Math.abs(result.decimal.lat - lat) < 1e-6 &&
      Math.abs(result.decimal.lng - lng) < 1e-6
    expect(hasMatch).toBe(false)
  }

  const toComparable = (result: ReturnType<typeof parseUniversal>) => {
    if ('error' in result) {
      return { type: 'error' as const, code: result.error.code }
    }
    if ('interpretations' in result) {
      return {
        type: 'ambiguous' as const,
        interpretations: result.interpretations.map((interpretation) => ({
          lat: interpretation.decimal.lat,
          lng: interpretation.decimal.lng,
          altitude: interpretation.decimal.altitude
        }))
      }
    }
    return {
      type: 'single' as const,
      lat: result.decimal.lat,
      lng: result.decimal.lng,
      altitude: result.decimal.altitude
    }
  }

  const expectEquivalent = (
    tokenized: ReturnType<typeof parseUniversal>,
    regex: ReturnType<typeof parseUniversal>
  ) => {
    const tokenizedComparable = toComparable(tokenized)
    const regexComparable = toComparable(regex)

    expect(tokenizedComparable.type).toBe(regexComparable.type)

    if (tokenizedComparable.type === 'error') {
      expect(tokenizedComparable.code).toBe(regexComparable.code)
      return
    }

    if (tokenizedComparable.type === 'single') {
      expect(tokenizedComparable.lat).toBeCloseTo(
        (regexComparable as typeof tokenizedComparable).lat,
        6
      )
      expect(tokenizedComparable.lng).toBeCloseTo(
        (regexComparable as typeof tokenizedComparable).lng,
        6
      )
      expect(tokenizedComparable.altitude).toBe(
        (regexComparable as typeof tokenizedComparable).altitude
      )
      return
    }

    const tokenizedInterpretations = tokenizedComparable.interpretations
    const regexInterpretations = (regexComparable as typeof tokenizedComparable)
      .interpretations

    expect(tokenizedInterpretations).toHaveLength(regexInterpretations.length)
    tokenizedInterpretations.forEach((interpretation, index) => {
      const match = regexInterpretations[index]
      expect(interpretation.lat).toBeCloseTo(match.lat, 6)
      expect(interpretation.lng).toBeCloseTo(match.lng, 6)
      expect(interpretation.altitude).toBe(match.altitude)
    })
  }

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

  describe('Tokenized parser (flagged)', () => {
    it('parses DD with token parser', () => {
      expectParsedWithTokens('40.123, -74.123', 40.123, -74.123)
    })

    it('handles direction-first swapped DD inputs (known divergence)', () => {
      expectParsedWithTokens('W74.123 N40.123', 40.123, -74.123)
      expectParsedWithTokens('E74.123 S40.123', -40.123, 74.123)
    })

    it('parses DDM with token parser', () => {
      const dmLat = 40 + 7.38 / 60
      const dmLng = -(74 + 7.38 / 60)
      expectParsedWithTokens('40° 7.38, -74° 7.38', dmLat, dmLng)
    })

    it('parses DMS with token parser', () => {
      const baseLat = 40 + 7 / 60 + 22.8 / 3600
      const baseLng = -(74 + 7 / 60 + 22.8 / 3600)
      expectParsedWithTokens('40 7 22.8, -74 7 22.8', baseLat, baseLng)
    })

    it('parses packed DMS with token parser', () => {
      const packedLat = 40 + 25.0999 / 60
      const packedLng = -(74 + 38.4668 / 60)
      expectParsedWithTokens('402505.994N743828.008W', packedLat, packedLng)
    })

    describe('Token-only improvements (not parity-locked)', () => {
      it('parses direction-first swapped DD variants', () => {
        expectParsedWithTokens('W74.123 N40.123', 40.123, -74.123)
        expectParsedWithTokens('W74.123, N40.123', 40.123, -74.123)
        expectParsedWithTokens('W74.123N40.123', 40.123, -74.123)
        expectParsedWithTokens('E74.123, S40.123', -40.123, 74.123)
        expectParsedWithTokens('E74.123S40.123', -40.123, 74.123)
      })

      it('parses direction-first swapped DD with altitude', () => {
        const result = parseUniversal('W74.123 N40.123 250m', {
          useTokenParser: true
        })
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
        expectParsedWithTokens('W7438.4668N4025.0999', packedLat, packedLng)
      })

      it('parses direction-first swapped packed DDM with altitude', () => {
        const result = parseUniversal('E7438.4668S4025.0999 125m', {
          useTokenParser: true
        })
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
        expectParsedWithTokens('W743828.008N402505.994', packedLat, packedLng)
      })

      it('parses direction-first swapped packed DMS with altitude', () => {
        const result = parseUniversal('E743828.008S402505.994 99m', {
          useTokenParser: true
        })
        expect(result).not.toHaveProperty('error')
        if (!('error' in result) && !('interpretations' in result)) {
          expect(result.decimal.lat).toBeCloseTo(-(40 + 25.0999 / 60), 6)
          expect(result.decimal.lng).toBeCloseTo(74 + 38.4668 / 60, 6)
          expect(result.decimal.altitude).toBe(99)
        }
      })

      it('documents divergence from regex parser for swapped DD', () => {
        expectRegexDoesNotMatch('W74.123 N40.123', 40.123, -74.123)
        expectRegexDoesNotMatch('E74.123 S40.123', -40.123, 74.123)
      })
    })
  })

  describe('A/B parity: tokenized vs regex', () => {
    const parityInputs = [
      '40.123, -74.123',
      '40.123° N 74.123° W',
      '40.123 -74.123',
      '40.123°,-74.123°',
      '40.123N74.123W',
      '40.123N 74.123W',
      'N40.123 W74.123',
      '+40.123 -074.123',
      '40.123, -74.123 250m',
      '40.123 -74.123 250',
      '40.123 | -74.123',
      '40.123 / -74.123',
      '40.123_-74.123',
      '40.123    -74.123',
      '   40.123, -74.123   ',
      '25.22, 45.23',
      '45.23 25.22',
      '23, 55, 122',
      '90, 0',
      '-90, 0',
      '0, 180',
      '0, -180',
      '0 0',
      '40° 7.38’ , -74° 7.38’',
      '40° 7.38, -74° 7.38',
      'N 40 7.38 W 74 7.38',
      '40 7.38 N 74 7.38 W',
      'N40 7.38 W74 7.38',
      'S40.123 E74.123',
      "40°7.38'N 74°7.38'W",
      '40°7’22.8"N, 74°7’22.8"W',
      '40°7’22.8"N 74°7’22.8"W',
      '40 7 22.8, -74 7 22.8',
      '40 7 22.8 N 74 7 22.8 W',
      'N40°7’22.8" W74°7’22.8"',
      '40:7:22.8N 74:7:22.8W',
      '40:7:23N,74:7:23W',
      '40°7’23" -74°7’23"',
      '40d 7’ 23" N 74d 7’ 23" W',
      '40°7’23"N 74°7’23"W',
      '40˚26′46″N 79˚58′56″W',
      '4007.38N7407.38W',
      'N4007.38W7407.38',
      '07438.4668W4025.0999N',
      '402505.994N743828.008W',
      '0402505.995E743828.007S',
      '40.123, -74.123, 250',
      '40° 7.38, -74° 7.38, 250',
      '40°7’22.8"N, 74°7’22.8"W 250m',
      '4025.0999N7438.4668W 250m',
      '402505.994N743828.008W 250m',
      '27.00N 087.00W',
      '27.00n 087.00w',
      '27.00N 087W',
      '+27.00 087W',
      '27N -87',
      'N27.00 W087',
      '27.00N/87W',
      '27.00n/87w',
      '27.00°N 087.00°W',
      '111, 111'
    ]

    parityInputs.forEach((input) => {
      it(`matches for "${input}"`, () => {
        const regex = parseUniversal(input)
        const tokenized = parseUniversal(input, { useTokenParser: true })
        expectEquivalent(tokenized, regex)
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
        expect(result).toHaveProperty('packedDdm')
        expect(result).toHaveProperty('packedDms')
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
