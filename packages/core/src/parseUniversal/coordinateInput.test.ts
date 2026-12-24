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
    '31,1342; 29,9794 (approx.)',
    '31,1342° 29,9794°',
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
    ['31,5N29,5E', 'lat,lng', 31.5, 29.5],
    ['W29,5S31,5', 'lng,lat', -31.5, -29.5],
    ['31,5 N 29,5 E', 'lat,lng', 31.5, 29.5],
    ['31,5S, 29,5W', 'lat,lng', -31.5, -29.5],
    ['W29,5 N31,5', 'lng,lat', 31.5, -29.5],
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

  it.each([
    '31,1342 29,9794',
    '31,5,29,5',
    '31,5, 29,5',
    '31,5 29',
    '31 29,5',
    '31,5 29.5',
    '31.5 29,5',
    '31,5 29,5 100m',
    'N40 W74,250',
    'W74N40,250',
    'N40,W74,250,5'
  ])('asks for an explicit separator for %s', (input) => {
    expect(detectFormat(input)).toBe('Unknown')
    expect(parseUniversal(input)).toMatchObject({
      error: { code: 'AMBIGUOUS_FORMAT' }
    })
    expect(convertCoordinate(input, 'DD')).toHaveProperty('error')
  })
})

describe('Coordinate triples and competing formats', () => {
  // A third comma-separated field is altitude even when both axes are
  // prefixed. Check all hemispheres in both input orders.
  it.each([
    ['N40,E74', 40, 74],
    ['N40,W74', 40, -74],
    ['S40,E74', -40, 74],
    ['S40,W74', -40, -74],
    ['E74,N40', 40, 74],
    ['W74,N40', 40, -74],
    ['E74,S40', -40, 74],
    ['W74,S40', -40, -74]
  ] as const)('keeps the altitude separate from %s', (axes, lat, lng) => {
    for (const [suffix, altitude] of [
      ['250', 250],
      [' 250', 250],
      ['250m', 250],
      ['-250', -250],
      ['250.5', 250.5]
    ] as const) {
      const input = `${axes},${suffix}`
      expect(detectFormat(input), input).toBe('DD')
      expect(parseUniversal(input), input).toMatchObject({
        detectedFormat: 'DD',
        decimal: { lat, lng, altitude }
      })
      expect(convertCoordinate(input, 'WKT'), input).toMatchObject({
        value: `POINT Z (${lng} ${lat} ${altitude})`
      })
    }
  })

  it.each([
    ['N 40, W 74,250', 'POINT Z (-74 40 250)'],
    ['(N40.125,W74,250)', 'POINT Z (-74 40.125 250)'],
    ['N40; W74,250', 'POINT (-74.25 40)'],
    ['N40 W74,250m', 'POINT Z (-74 40 250)'],
    ['N40 W74,250°', 'POINT (-74.25 40)'],
    ['N40 W74,250 120m', 'POINT Z (-74.25 40 120)'],
    ['N40,5 W74,25', 'POINT (-74.25 40.5)'],
    ['N40,5; W74,25; 250', 'POINT Z (-74.25 40.5 250)'],
    ['40,5N,74W', 'POINT (-74 40.5)']
  ])('preserves field boundaries in %s', (input, value) => {
    expect(convertCoordinate(input, 'WKT')).toMatchObject({ value })
  })

  it.each([
    ['40;74;250m', 40, 74, 250],
    ['40; 74; 250 M', 40, 74, 250],
    ['40 74 250m', 40, 74, 250],
    ['40,74,250m', 40, 74, 250],
    ['40:74:250', 40, 74, 250],
    ['40|74|250m', 40, 74, 250],
    ['40,-74,250', 40, -74, 250],
    ['40,74,250', 40, 74, 250],
    ['40,74,-50', 40, 74, -50],
    ['40.5,-74.25,250', 40.5, -74.25, 250],
    ['31,5; 29,5; 100 metres', 31.5, 29.5, 100],
    ['31,5; 29,5; 100meters', 31.5, 29.5, 100],
    ['31,5; 29,5 100m', 31.5, 29.5, 100],
    ['31,5; 29,5, 100m', 31.5, 29.5, 100],
    ['31,5; 29,5; -12,5m', 31.5, 29.5, -12.5]
  ] as const)(
    'keeps the altitude and both readings of %s',
    (input, lat, lng, altitude) => {
      expect(detectFormat(input)).toBe('DD')
      expect(parseUniversal(input)).toMatchObject({
        detectedFormat: 'DD',
        interpretations: [
          { decimal: { lat, lng, altitude } },
          { decimal: { lat: lng, lng: lat, altitude } }
        ]
      })
      expect(convertCoordinate(input, 'WKT')).toMatchObject({
        interpretations: [
          { value: `POINT Z (${lng} ${lat} ${altitude})` },
          { value: `POINT Z (${lat} ${lng} ${altitude})` }
        ]
      })
    }
  )

  it.each([
    ['40 26,79 58', 'DDM', 40.433333, 79.966667],
    ['40 26 79 58 100m', 'DDM', 40.433333, 79.966667],
    ['40 26 46 79 58 56 100m', 'DMS', 40.446111, 79.982222]
  ] as const)('keeps numeric angles in %s', (input, format, lat, lng) => {
    expect(detectFormat(input)).toBe(format)
    expect(parseUniversal(input)).toMatchObject({
      interpretations: [
        { decimal: { lat, lng } },
        { decimal: { lat: lng, lng: lat } }
      ]
    })
  })

  it.each([
    '40;74;250ft',
    '40,-74,250 ft',
    '31,5;29,5;100ft',
    '40 74 2km',
    '(40;74;250ft)',
    '(40;74;250ft)!',
    '" (40;74;250ft) "',
    '40N 74W 250 ft.',
    '[40, -74, 250 ft]',
    'Location: 40;74;250ft (approx)',
    '40N 74E 250ft',
    'N40,W74,250ft',
    '40.125N,74.125W,250ft',
    '40° 30′ N 74° 15′ W 250ft',
    '31d08m03.12sN 29d58m45.84sE 100 ft',
    '402646N0795856W 2km'
  ])(
    'rejects unsupported altitude units in %s even with a DD hint',
    (input) => {
      expect(detectFormat(input)).toBe('Unknown')
      expect(parseUniversal(input)).toMatchObject({
        error: { code: 'INVALID_FORMAT' }
      })
      expect(parseUniversal(input, { overrideFormat: 'DD' })).toHaveProperty(
        'error'
      )
      expect(convertCoordinate(input, 'WKT')).toHaveProperty('error')
    }
  )

  it('retains zero altitude when both orders give the same point', () => {
    expect(parseUniversal('0,0,0')).toMatchObject({
      decimal: { lat: 0, lng: 0, altitude: 0 }
    })
  })

  it('checks the axes before picking an order for a compact triple', () => {
    expect(parseUniversal('-122,37,250')).toMatchObject({
      order: 'lng,lat',
      decimal: { lat: 37, lng: -122, altitude: 250 }
    })
    expect(parseUniversal('200;300;100m')).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
  })

  it.each([
    ['40N74W', 40, -74],
    ['n40w74', 40, -74],
    ['74W40S', -40, -74],
    ['E74S40', -40, 74],
    ['1n2e', 1, 2],
    ['0N0E', 0, 0],
    ['90N180W', 90, -180],
    ['E180S90', -90, 180]
  ] as const)('prefers in-range whole degrees for %s', (input, lat, lng) => {
    expect(detectFormat(input)).toBe('DD')
    expect(parseUniversal(input)).toMatchObject({
      detectedFormat: 'DD',
      decimal: { lat, lng }
    })
    expect(convertCoordinate(input, 'WKT')).toMatchObject({
      value: `POINT (${lng} ${lat})`
    })
    expect(parseUniversal(input, { overrideFormat: 'Geohash' })).toMatchObject({
      detectedFormat: 'Geohash'
    })
  })

  it.each([
    '4074250m',
    '4074250ft',
    'u4pruydqm',
    '01234567',
    '91n74w',
    '40n181w',
    '40n74s',
    '40n07458w'
  ])('keeps %s as a compact geohash', (input) => {
    expect(detectFormat(input)).toBe('Geohash')
  })

  it('keeps Earth-centered coordinates distinct from an altitude triple', () => {
    expect(detectFormat('6378137,0,0')).toBe('ECEF')
  })
})

describe('DMS seconds and hemispheres', () => {
  it.each([
    ['N', 31.1342],
    ['n', 31.1342],
    ['S', -31.1342],
    ['s', -31.1342]
  ] as const)(
    'keeps %s on the first angle before a longitude prefix',
    (ns, lat) => {
      for (const ew of ['E', 'e', 'W', 'w']) {
        const lng = ew.toUpperCase() === 'E' ? 29.9794 : -29.9794
        for (const space of ['', ' ']) {
          const input = `31d08m03.12${ns} ${ew}${space}29d58m45.84`
          expect(detectFormat(input), input).toBe('DMS')
          expect(parseUniversal(input), input).toMatchObject({
            order: 'lat,lng',
            decimal: { lat, lng }
          })
        }
      }
    }
  )

  it('allows seconds markers without hemispheres', () => {
    expect(parseUniversal('31d08m03.12s 29d58m45.84s')).toMatchObject({
      interpretations: [
        { decimal: { lat: 31.1342, lng: 29.9794 } },
        { decimal: { lat: 29.9794, lng: 31.1342 } }
      ]
    })
  })

  it.each([
    ['lat: 31d08m03.12s, lng: 29d58m45.84s', 31.1342, 29.9794],
    ['lat: 31d08m03.12s, lng: 29d58m45.84e', -31.1342, 29.9794],
    ['lng: 29d58m45.84w, lat: 31d08m03.12s', -31.1342, -29.9794],
    ['31d08m03.12s N 29d58m45.84E', 31.1342, 29.9794],
    ['29d58m45.84s E 31d08m03.12S', -31.1342, 29.9794],
    ['31d08m03.12S E 29d58m45.84 250m', -31.1342, 29.9794],
    ['31d08m03s 29d58m45e', -31.134167, 29.979167],
    ['N31d08m03.12s E29d58m45.84s', 31.1342, 29.9794],
    ['W29d58m45.84s S31d08m03.12s', -31.1342, -29.9794],
    ['31d08m03.12s 29d58m45.84e', -31.1342, 29.9794],
    ['31d 08m 03.12 s, 29d 58m 45.84 w', -31.1342, -29.9794],
    ['29d58m45.84W 31d08m03.12s', -31.1342, -29.9794],
    ['31d08m03.12S 29d58m45.84E', -31.1342, 29.9794],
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

describe('A "d" after a digit', () => {
  it.each([
    ['1ku0gu2r6d', -63.12481, -117.95975],
    ['85du5h0z8d', 20.4139, -175.99992],
    ['8wdc92vb3d', 36.83035, -153.56991],
    ['jgez4b0g3d', -69.08146, 84.14539],
    ['Q1D', -35.85938, 93.51563]
  ])('reads %s as a Geohash', (input, lat, lng) => {
    const result = parseUniversal(input)
    expect(result).toMatchObject({
      detectedFormat: 'Geohash',
      decimal: {
        lat: expect.closeTo(lat, 4),
        lng: expect.closeTo(lng, 4)
      }
    })
    expect(parseUniversal(input, { overrideFormat: 'Geohash' })).toEqual(result)
  })

  it.each([
    ['31D EF 72571 52582', 'MGRS'],
    ['31DEF7257152582', 'MGRS'],
    ['31D EF7257152582', 'MGRS'],
    ['31D 572571 2552582', 'UTM'],
    ['31D, 572571, 2552582', 'UTM'],
    ['572571 2552582 31D', 'UTM'],
    ['572571, 2552582, 31D', 'UTM']
  ])('keeps zone 31D in %s', (input, format) => {
    expect(parseUniversal(input)).toMatchObject({
      detectedFormat: format,
      mgrs: '31D EF 72571 52582'
    })
  })

  it.each([
    '40.5d, -74.25d',
    '40.5d -74.25d',
    '40.5 d N, 74.25 d W',
    'N40.5d W74.25d',
    '40.5D N 74.25D W',
    '40.5deg, -74.25deg',
    "40d 30' N 74d 15' W",
    '40d 30.0m N 74d 15.0m W',
    'lat: 40.5d, lng: -74.25d'
  ])('still marks degrees in %s', (input) => {
    const result = parseUniversal(input)
    const [first] =
      'interpretations' in result ? result.interpretations : [result]
    expect(first).toMatchObject({ decimal: { lat: 40.5, lng: -74.25 } })
  })

  it.each([
    '40d, 74d',
    'N40d E74d',
    'N40E74d',
    '40d N 74d E',
    'lat: 40d, lng: 74d'
  ])('still marks whole degrees in %s', (input) => {
    const result = parseUniversal(input)
    const [first] =
      'interpretations' in result ? result.interpretations : [result]
    expect(first).toMatchObject({ decimal: { lat: 40, lng: 74 } })
  })
})
