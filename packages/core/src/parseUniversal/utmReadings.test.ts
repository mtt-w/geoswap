import { describe, expect, it } from 'vitest'

import { convertCoordinate, parseUniversal } from './index'
import { detectFormat } from './parsers/detectFormat'

describe('UTM designators', () => {
  // Checked with proj4 2.23.0 using the northern and southern UTM projections
  // for zones 11 and 10. Only the northern points lie in latitude band S.
  it.each([
    ['11S 300891 3719717', -56.624349, -120.245689, 33.59862, -119.14584],
    ['11 s 300891 3719717', -56.624349, -120.245689, 33.59862, -119.14584],
    ['554577,4183342,10S', -52.497323, -122.196057, 37.795819, -122.380093],
    [
      '554577.25, 4183342.75, 10 s',
      -52.497316,
      -122.196053,
      37.795825,
      -122.38009
    ]
  ] as const)(
    'keeps both meanings of S in %s',
    (input, lat, lng, bandLat, bandLng) => {
      expect(detectFormat(input)).toBe('UTM')
      expect(parseUniversal(input)).toMatchObject({
        detectedFormat: 'UTM',
        decimal: { lat, lng },
        utmBandAlternative: {
          detectedFormat: 'UTM',
          decimal: { lat: bandLat, lng: bandLng }
        }
      })
      expect(convertCoordinate(input, 'DD')).toMatchObject({
        value: `${lat}, ${lng}`,
        utmBandAlternative: { value: `${bandLat}, ${bandLng}` }
      })
    }
  )

  it('round-trips the hemisphere output even when a latitude band is possible', () => {
    const input = '11S 300891 3719717'
    const result = parseUniversal(input)
    if (!('decimal' in result) || !result.utmBandAlternative)
      throw new Error('Expected both meanings of S')
    // The southern point lies west of zone 11. Its natural zone is 10.
    expect(result.utm).toBe('10S 668975.08 3721035.81')
    expect(result.utmBandAlternative.utm).toBe('11N 300891 3719717')
    for (const reading of [result, result.utmBandAlternative]) {
      expect(parseUniversal(reading.utm)).toMatchObject({
        decimal: reading.decimal
      })
    }
  })

  it.each([
    ['31S 500000 3540435', false],
    ['31S 500000 3540436', true],
    ['31S 500000 4427757', true],
    ['31S 500000 4427758', false],
    ['31S 500000 9999999', false],
    ['31N 500000 0', false],
    ['56S 334368 6250948', false],
    ['Z 2106113 1398202', false]
  ] as const)(
    'checks the band before offering a second location for %s',
    (input, hasBand) => {
      const result = parseUniversal(input)
      expect(result).toHaveProperty('decimal')
      expect('utmBandAlternative' in result).toBe(hasBand)
    }
  )

  it('validates other latitude bands in easting-first input', () => {
    expect(parseUniversal('452483,5411728,31U')).toMatchObject({
      detectedFormat: 'UTM',
      decimal: { lat: expect.closeTo(48.8567, 3) }
    })
    expect(parseUniversal('452483,5411728,31C')).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
  })

  it.each([
    '554577,4183342,0S',
    '554577,4183342,61S',
    '554577,4183342,10I',
    '554577,10000001,10S'
  ])('rejects an invalid grid in %s', (input) => {
    expect(parseUniversal(input)).toHaveProperty('error')
  })

  it.each(['554577,4183342,10S,250m', '554577.25 4183342 10 S -25'])(
    'rejects altitude for %s',
    (input) => {
      expect(detectFormat(input)).toBe('UTM')
      expect(parseUniversal(input)).toMatchObject({
        error: { code: 'ALTITUDE_NOT_ALLOWED' }
      })
    }
  )

  it('keeps ordinary lat/lon tokens out of easting-first UTM', () => {
    expect(detectFormat('31 08 03S 29 58 45E')).toBe('DMS')
    expect(detectFormat('40.5, 29.5, 10')).toBe('DD')
  })
})
