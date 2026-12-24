import { describe, expect, it } from 'vitest'

import { convertCoordinate, parseUniversal } from './index'
import { detectFormat } from './parsers/detectFormat'

describe('Coordinate links', () => {
  it.each([
    ['geo:37.423021,-122.083739', 37.423021, -122.083739],
    ['GEO:-34.5,18.25;crs=wgs84;u=12', -34.5, 18.25],
    [
      'https://www.google.com/maps?q=37.423021,-122.083739',
      37.423021,
      -122.083739
    ],
    ['https://maps.google.com/?q=31.1342%2C+29.9794&z=14', 31.1342, 29.9794],
    ['https://google.com/maps/search/?api=1&query=-31.5%2C29.25', -31.5, 29.25],
    ['https://www.google.com/maps/@31.5,29.25,15z', 31.5, 29.25],
    [
      'https://www.google.com/maps/place/Example/@1,2,12z/data=!3d31.5!4d29.25',
      31.5,
      29.25
    ],
    [
      'https://maps.apple.com/frame?center=38.875270%2C-77.007590',
      38.87527,
      -77.00759
    ],
    ['https://maps.apple.com/?ll=31.5,29.25&q=The+pin&z=15', 31.5, 29.25],
    ['https://maps.apple.com/place?coordinate=-31.5%2C29.25', -31.5, 29.25]
  ] as const)('uses latitude first for %s', (input, lat, lng) => {
    expect(detectFormat(input)).toBe('DD')
    expect(parseUniversal(input)).toMatchObject({
      detectedFormat: 'DD',
      order: 'lat,lng',
      decimal: { lat, lng }
    })
    expect(convertCoordinate(input, 'WKT')).toMatchObject({
      order: 'lat,lng',
      value: `POINT (${lng} ${lat})`
    })
  })

  it('preserves altitude separately from uncertainty and respects display options', () => {
    const input = 'geo:12,34,-5.5;u=10'
    expect(parseUniversal(input)).toMatchObject({
      decimal: { lat: 12, lng: 34, altitude: -5.5 },
      wkt: 'POINT Z (34 12 -5.5)'
    })
    expect(
      convertCoordinate(input, 'WKT', { preserveAltitude: false })
    ).toMatchObject({ value: 'POINT (34 12)' })
    expect(parseUniversal('geo:0,0,0')).toMatchObject({
      decimal: { altitude: 0 }
    })
  })

  it.each([
    'geo:100,45',
    'geo:0,-181',
    'https://www.google.com/maps?q=100,45',
    'https://maps.apple.com/frame?center=-91,10'
  ])('rejects out-of-range values instead of swapping %s', (input) => {
    expect(parseUniversal(input)).toMatchObject({
      error: { code: 'OUT_OF_RANGE' }
    })
  })

  it.each([
    'geo:31',
    'geo:1,2,3,4',
    'geo:1,2;crs=unknown',
    'geo:1,2;u=-2',
    'geo:1,2?z=10',
    'https://www.google.com/maps?q=1,2,3',
    'https://www.google.com/maps?q=1,2&q=3,4',
    'https://maps.apple.com/?ll=1,2&center=3,4',
    'https://www.google.com/maps/place/Pins/data=!3d1!4d2!3d3!4d4',
    'https://www.google.com/maps/dir/1,2/3,4/@5,6,7z',
    'https://www.google.com/maps?q=Main+St&z=12',
    'https://www.google.com/search?q=1,2',
    'https://www.google.com.evil.example/maps?q=1,2',
    'https://maps.apple.com@evil.example/?ll=1,2',
    'https://maps.apple.com/frame?center=1%252C2',
    'https://maps.apple.com/frame?center=%zz,2',
    'https://maps.app.goo.gl/abcd1234',
    'https://example.com/?lat=1&lng=2',
    'https://[invalid]/maps?q=1,2',
    'ftp://maps.apple.com/?ll=1,2'
  ])('prevents fallback to loose numeric parsing for %s', (input) => {
    expect(detectFormat(input)).toBe('Unknown')
    expect(parseUniversal(input, { overrideFormat: 'DD' })).toMatchObject({
      error: { code: 'INVALID_FORMAT' }
    })
    expect(convertCoordinate(input, 'WKT')).toHaveProperty('error')
  })
})
