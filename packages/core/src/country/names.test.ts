import { describe, expect, it } from 'vitest'

import { shortCountryName } from './names'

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
  ])('keeps the given name with %s', (_case, countryCode) => {
    expect(shortCountryName({ countryCode, country: 'Somewhere' })).toBe(
      'Somewhere'
    )
  })
})
