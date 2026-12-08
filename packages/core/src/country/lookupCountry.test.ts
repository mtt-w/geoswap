import { describe, expect, it } from 'vitest'

import { lookupCountry } from './lookupCountry'
import type { CountryAnswer } from './types'

const country = (lat: number, lon: number) => {
  const answer = lookupCountry(lat, lon)
  if (answer?.kind !== 'country') {
    throw new Error(`expected a country at ${lat}, ${lon}`)
  }
  return answer
}

const codes = (answer: CountryAnswer & { kind: 'country' }) =>
  answer.neighbours.map((neighbour) => neighbour.code)

describe('lookupCountry', () => {
  it.each([
    ['Cairo', 30.0444, 31.2357, 'EG', 'Egypt'],
    ['Taipei', 25.033, 121.5654, 'TW', 'Taiwan'],
    ['Pristina', 42.6629, 21.1655, 'XK', 'Kosovo'],
    ['Gibraltar', 36.14, -5.35, 'GI', 'Gibraltar'],
    ['San Juan', 18.4, -66.1, 'PR', 'Puerto Rico'],
    ['Hong Kong', 22.32, 114.17, 'HK', 'Hong Kong'],
    ['Nuuk', 64.18, -51.7, 'GL', 'Greenland'],
    ['Longyearbyen', 78.22, 15.6, 'SJ', 'Svalbard & Jan Mayen'],
    ['Cayenne', 4.93, -52.33, 'GF', 'French Guiana'],
    ['Baarle-Hertog, a Belgian enclave', 51.4398, 4.929, 'BE', 'Belgium'],
    ['5 km off Alexandria', 31.25, 29.86, 'EG', 'Egypt'],
    ['Bermuda', 32.3, -64.75, 'BM', 'Bermuda'],
    ['Tristan da Cunha', -37.11, -12.29, 'SH', 'St. Helena'],
    ['the middle of Kansas', 38.5, -98.5, 'US', 'United States']
  ])('puts %s in %s', (_place, lat, lon, code, name) => {
    expect(country(lat, lon)).toMatchObject({ code, name })
  })

  it.each([
    ['150 km north of Egypt', 33.0, 27.5, 'Mediterranean Sea'],
    ['the mid-Atlantic', 30, -30, 'North Atlantic Ocean']
  ])('names the water %s', (_place, lat, lon, name) => {
    expect(lookupCountry(lat, lon)).toEqual({ kind: 'water', name })
  })

  it('names the water at Null Island', () => {
    expect(lookupCountry(0, 0)).toMatchObject({ kind: 'water' })
    expect(lookupCountry(0, 0)?.name).toBeTruthy()
  })

  describe('disputed areas', () => {
    it.each([
      ['Simferopol', 44.95, 34.1],
      ['Sevastopol', 44.6, 33.52]
    ])('shows %s in Ukraine, marked occupied', (_place, lat, lon) => {
      expect(country(lat, lon)).toMatchObject({
        code: 'UA',
        disputed: { name: 'Crimea', claim: 'Occupied by Russia since 2014' }
      })
    })

    it('marks Laayoune disputed in Morocco', () => {
      expect(country(27.15, -13.2)).toMatchObject({
        code: 'MA',
        disputed: {
          name: 'Western Sahara',
          claim: 'Administered by Morocco, claimed by the Sahrawi Republic'
        }
      })
    })

    it('marks East Jerusalem disputed in Israel', () => {
      expect(country(31.7767, 35.2316)).toMatchObject({
        code: 'IL',
        disputed: {
          name: 'East Jerusalem',
          claim: 'Administered by Israel, claimed by Palestine'
        }
      })
    })

    it.each([
      ['Taipei', 25.033, 121.5654, 'TW'],
      ['Pristina', 42.6629, 21.1655, 'XK'],
      ['Ramallah', 31.9, 35.2, 'PS'],
      ['Gaza City', 31.5017, 34.4667, 'PS'],
      ['Tel Aviv', 32.08, 34.78, 'IL'],
      ['Donetsk', 48.0, 37.8, 'UA'],
      ['Mariupol', 47.1, 37.55, 'UA'],
      ['Kherson', 46.64, 32.62, 'UA'],
      ['Sukhumi', 43.0, 41.02, 'GE'],
      ['Tiraspol', 46.84, 29.63, 'MD'],
      ['Iturup, in the Kuril Islands', 45.2, 147.9, 'RU']
    ])('does not mark %s disputed', (_place, lat, lon, code) => {
      expect(country(lat, lon)).toMatchObject({ code, disputed: null })
    })

    it('names Northern Cyprus, which has no code', () => {
      expect(country(35.34, 33.32)).toMatchObject({
        code: null,
        name: 'Northern Cyprus',
        disputed: {
          name: 'Northern Cyprus',
          claim: 'Self-governing, claimed by Cyprus'
        }
      })
    })

    it('names the Spratly Islands from the disputed layer', () => {
      expect(country(10.181, 114.367)).toMatchObject({
        code: null,
        name: 'Spratly Islands'
      })
    })
  })

  describe('near a border', () => {
    it('names Mexico 300 m north of the border at San Ysidro', () => {
      expect(country(32.545, -117.03)).toMatchObject({ code: 'US' })
      expect(codes(country(32.545, -117.03))).toEqual(['MX'])
    })

    it('names no neighbours in the middle of Kansas', () => {
      expect(country(38.5, -98.5).neighbours).toEqual([])
    })

    it('does not name Russia just north of Crimea', () => {
      expect(country(46.2, 33.7)).toMatchObject({ code: 'UA', neighbours: [] })
    })

    it('shows the Sivash lagoon, in Crimea, as Ukraine', () => {
      expect(country(45.9, 34.3)).toMatchObject({
        code: 'UA',
        disputed: { name: 'Crimea' }
      })
    })

    it('names Israel in Gaza City', () => {
      expect(codes(country(31.5017, 34.4667))).toEqual(['IL'])
    })
  })

  describe('input', () => {
    it.each([
      ['not a number', Number.NaN, 0],
      ['infinite', 0, Number.POSITIVE_INFINITY],
      ['past the pole', 91, 0],
      ['past the other pole', -91, 0]
    ])('returns null for a latitude or longitude %s', (_case, lat, lon) => {
      expect(lookupCountry(lat, lon)).toBeNull()
    })

    it('wraps the longitude', () => {
      expect(lookupCountry(30.0444, 31.2357 + 360)).toEqual(
        lookupCountry(30.0444, 31.2357)
      )
      expect(lookupCountry(30.0444, 31.2357 - 720)).toEqual(
        lookupCountry(30.0444, 31.2357)
      )
    })

    it('answers at the poles', () => {
      expect(lookupCountry(-90, 0)).toMatchObject({ kind: 'country' })
      expect(lookupCountry(90, 0)).toMatchObject({ kind: 'water' })
    })
  })
})
