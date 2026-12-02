import { describe, expect, it } from 'vitest'

import { cityLevelPlace, previewLabel, shortCountryName } from './place'
import type { Place } from './types'

const cairo: Place = {
  label: 'Bulaq Abu al Ila, Cairo, Al Qahirah, Egypt',
  locality: 'Bulaq Abu al Ila',
  city: 'Cairo',
  region: 'Al Qahirah',
  regionCode: 'EG-C',
  country: 'Egypt',
  countryCode: 'EG',
  postcode: '11519',
  street: null,
  housenumber: null
}

const nowhere: Place = {
  ...cairo,
  label: '',
  locality: null,
  city: null,
  region: null,
  regionCode: null,
  country: null,
  countryCode: null,
  postcode: null
}

describe('previewLabel', () => {
  it.each<[string, Partial<Place>, string]>([
    ['the city and country', {}, 'Cairo, Egypt'],
    [
      'the locality without a city',
      { city: null, locality: 'Siwa' },
      'Siwa, Egypt'
    ],
    [
      'the locality without a country',
      { country: null, countryCode: null },
      'Bulaq Abu al Ila'
    ],
    [
      'the city alone without a locality or country',
      { country: null, countryCode: null, locality: null },
      'Cairo'
    ],
    [
      'the region without a city or locality',
      { city: null, locality: null },
      'Al Qahirah, Egypt'
    ],
    [
      'the country with nothing finer',
      { city: null, locality: null, region: null },
      'Egypt'
    ],
    [
      'a city-state’s name once',
      { city: 'Singapore', country: 'Singapore', countryCode: 'SG' },
      'Singapore'
    ]
  ])('uses %s', (_case, change, label) => {
    expect(previewLabel({ ...cairo, ...change })).toBe(label)
  })

  it('names a body of water by the provider’s label', () => {
    expect(previewLabel({ ...nowhere, label: 'Pacific Ocean' })).toBe(
      'Pacific Ocean'
    )
  })

  it('shortens a long official country name', () => {
    expect(
      previewLabel({
        ...cairo,
        locality: 'Westminster',
        city: 'London',
        region: 'England',
        country: 'United Kingdom of Great Britain and Northern Ireland',
        countryCode: 'GB'
      })
    ).toBe('London, United Kingdom')
  })
})

describe('shortCountryName', () => {
  it.each([
    [
      'GB',
      'United Kingdom of Great Britain and Northern Ireland',
      'United Kingdom'
    ],
    [
      'gb',
      'United Kingdom of Great Britain and Northern Ireland',
      'United Kingdom'
    ],
    ['US', 'United States of America (the)', 'United States'],
    ['RU', 'Russian Federation (the)', 'Russia'],
    ['HK', 'Hong Kong', 'Hong Kong'],
    ['CD', 'Congo (the Democratic Republic of the)', 'DR Congo'],
    ['EG', 'Egypt', 'Egypt']
  ])('names %s (%s) as %s', (countryCode, country, name) => {
    expect(shortCountryName({ countryCode, country })).toBe(name)
  })

  it.each([
    ['no code', null],
    ['a malformed code', 'XYZ'],
    ['an unassigned code', 'QQ']
  ])('keeps the provider’s name with %s', (_case, countryCode) => {
    expect(shortCountryName({ countryCode, country: 'Somewhere' })).toBe(
      'Somewhere'
    )
  })
})

describe('cityLevelPlace', () => {
  it('drops the district and postcode and shortens the label', () => {
    expect(cityLevelPlace(cairo)).toEqual({
      ...cairo,
      label: 'Cairo, Egypt',
      locality: null,
      postcode: null
    })
  })

  it('keeps the locality as the city when there is no city', () => {
    expect(
      cityLevelPlace({ ...cairo, city: null, locality: 'Siwa' })
    ).toMatchObject({ label: 'Siwa, Egypt', city: 'Siwa', locality: null })
  })

  it('keeps a point with no place empty', () => {
    expect(cityLevelPlace(null)).toBeNull()
  })
})
