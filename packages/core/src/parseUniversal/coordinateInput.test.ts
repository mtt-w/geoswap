import { describe, expect, it } from 'vitest'

import { convertCoordinate, parseUniversal } from './index'
import { detectFormat } from './parsers/detectFormat'

describe('Coordinate order', () => {
  it.each(['0, 0', '12.5; 12.5', '(-1, -1)', '-0, 0'])(
    'returns a single location for %s',
    (input) => {
      expect(parseUniversal(input)).toHaveProperty('decimal')
      expect(convertCoordinate(input, 'WKT')).toHaveProperty('value')
    }
  )

  it('keeps the altitude separated from decimal-comma values', () => {
    expect(convertCoordinate('31,5; 29,5; 12,3', 'WKT')).toMatchObject({
      interpretations: [
        { value: 'POINT Z (29.5 31.5 12.3)' },
        { value: 'POINT Z (31.5 29.5 12.3)' }
      ]
    })
  })

  it('compares unrounded values and keeps altitude', () => {
    expect(parseUniversal('12.01, 12.02, 25', { decimal: 0 })).toMatchObject({
      interpretations: [
        { wkt: 'POINT Z (12.02 12.01 25)' },
        { wkt: 'POINT Z (12.01 12.02 25)' }
      ]
    })
  })

  it.each([
    '(31.1342, 29.9794)',
    '[31.1342, 29.9794]',
    '{31.1342, 29.9794}',
    '<31.1342, 29.9794>',
    '"31.1342, 29.9794"',
    'coordinates: 31.1342, 29.9794',
    'Location: 31.1342, 29.9794',
    '31.1342, 29.9794 (approx)',
    '31.1342, 29.9794!',
    '31.1342 - 29.9794',
    '31.1342 – 29.9794',
    '31.1342 — 29.9794',
    '31.1342;29.9794',
    '31,1342; 29,9794',
    '31,1342; 29,9794 (approx)',
    '31,1342 | 29,9794',
    '31,1342 / 29,9794',
    '31,1342\\29,9794',
    '31,1342_29,9794',
    '31,1342:29,9794'
  ])('preserves both readings of %s', (input) => {
    expect(detectFormat(input)).toBe('DD')
    expect(parseUniversal(input)).toMatchObject({
      interpretations: [
        { order: 'lat,lng', decimal: { lat: 31.1342, lng: 29.9794 } },
        { order: 'lng,lat', decimal: { lat: 29.9794, lng: 31.1342 } }
      ]
    })
    expect(convertCoordinate(input, 'WKT')).toMatchObject({
      interpretations: [
        { value: 'POINT (29.9794 31.1342)' },
        { value: 'POINT (31.1342 29.9794)' }
      ]
    })
  })

  it.each(["31° 30' 29° 15'", '31° 30\' 0" 29° 15\' 0"'])(
    'keeps both unlabeled readings of %s',
    (input) => {
      expect(parseUniversal(input)).toMatchObject({
        interpretations: [
          { decimal: { lat: 31.5, lng: 29.25 } },
          { decimal: { lat: 29.25, lng: 31.5 } }
        ]
      })
    }
  )

  it.each([
    ['(31.1342 -29.9794)', 'POINT (-29.9794 31.1342)'],
    ['-31,1342;29,9794', 'POINT (29.9794 -31.1342)']
  ])('preserves an attached minus sign in %s', (input, value) => {
    expect(convertCoordinate(input, 'WKT')).toMatchObject({
      interpretations: [{ value }, expect.anything()]
    })
  })

  it.each([
    ['(120, 45)', 'lng,lat', 45, 120],
    ['Location: 31 N, 29 W', 'lat,lng', 31, -29],
    ['29,5 W; 31,5 N', 'lng,lat', 31.5, -29.5],
    ['lat: 31,1342; lng: 29,9794', 'lat,lng', 31.1342, 29.9794],
    ['lat: 31, lon: 29', 'lat,lng', 31, 29],
    ['POINT (29 31)', 'lng,lat', 31, 29],
    ['{"type":"Point","coordinates":[29,31]}', 'lng,lat', 31, 29]
  ])(
    'keeps the defined or only valid order in %s',
    (input, order, lat, lng) => {
      expect(parseUniversal(input)).toMatchObject({
        order,
        decimal: { lat, lng }
      })
    }
  )

  it.each(['31,1342 29,9794', '31,5,29,5', '31,5, 29,5', '31,5 29', '31 29,5'])(
    'asks for an explicit separator for %s',
    (input) => {
      expect(detectFormat(input)).toBe('Unknown')
      expect(parseUniversal(input)).toMatchObject({
        error: { code: 'AMBIGUOUS_FORMAT' }
      })
      expect(convertCoordinate(input, 'DD')).toHaveProperty('error')
    }
  )
})

describe('DMS seconds and hemispheres', () => {
  it('allows seconds markers without hemispheres', () => {
    expect(parseUniversal('31d08m03.12s 29d58m45.84s')).toMatchObject({
      interpretations: [
        { decimal: { lat: 31.1342, lng: 29.9794 } },
        { decimal: { lat: 29.9794, lng: 31.1342 } }
      ]
    })
  })

  it.each([
    ['31d08m03.12sN 29d58m45.84sE', 31.1342, 29.9794],
    ['31d08m03.12s N29d58m45.84s E', 31.1342, 29.9794],
    ['31d08m03.12sS 29d58m45.84sW', -31.1342, -29.9794],
    ['31d 08m 03.12s N, 29d 58m 45.84s W', 31.1342, -29.9794],
    ['29 d 58 m 45.84 s E 31 d 08 m 03.12 s S', -31.1342, 29.9794],
    ["31°08'03.12S 29°58'45.84E", -31.1342, 29.9794]
  ])('parses %s', (input, lat, lng) => {
    expect(detectFormat(input)).toBe('DMS')
    expect(parseUniversal(input)).toMatchObject({
      detectedFormat: 'DMS',
      decimal: { lat, lng }
    })
  })
})
