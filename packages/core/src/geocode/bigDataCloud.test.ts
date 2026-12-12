import { describe, expect, it, vi } from 'vitest'

import {
  createBigDataCloudGeocoder,
  placeFromBigDataCloud
} from './bigDataCloud'
import { GeocodeError } from './types'

// Real responses (trimmed to the fields read), fetched 2026-12-01.
const cairo = {
  countryName: 'Egypt',
  countryCode: 'EG',
  principalSubdivision: 'Al Qahirah',
  principalSubdivisionCode: 'EG-C',
  city: 'Cairo',
  locality: 'Bulaq Abu al Ila',
  postcode: '11519',
  localityInfo: {
    administrative: [
      { name: 'Egypt', adminLevel: 2 },
      { name: 'Cairo', adminLevel: 4 },
      { name: 'Al Qahirah', adminLevel: 4 }
    ],
    informative: [
      { name: 'Africa', description: 'continent' },
      {
        name: 'Bulaq Abu al Ila',
        description: 'urban district of Cairo, Egypt'
      }
    ]
  }
}

const us = {
  countryName: 'United States of America',
  countryCode: 'US'
}

const pitman = {
  ...us,
  principalSubdivision: 'New Jersey',
  city: 'Philadelphia',
  locality: 'Pitman',
  localityInfo: {
    administrative: [
      { name: 'United States of America', adminLevel: 2 },
      { name: 'New Jersey', adminLevel: 4 },
      { name: 'Philadelphia', adminLevel: 8 },
      { name: 'Gloucester County', adminLevel: 6 },
      { name: 'Pitman', adminLevel: 8 }
    ]
  }
}

const oakRidge = {
  ...us,
  principalSubdivision: 'Florida',
  city: 'Orlando',
  locality: 'Oak Ridge',
  localityInfo: {
    administrative: [
      { name: 'United States of America', adminLevel: 2 },
      { name: 'Florida', adminLevel: 4 },
      { name: 'Orange County', adminLevel: 6 },
      { name: 'Orlando', adminLevel: 8 }
    ],
    informative: [{ name: 'Oak Ridge', description: 'census-designated place' }]
  }
}

const brooklyn = {
  ...us,
  principalSubdivision: 'New York',
  city: 'New York City',
  locality: 'Brooklyn',
  localityInfo: {
    administrative: [
      { name: 'United States of America', adminLevel: 2 },
      { name: 'New York', adminLevel: 4 },
      { name: 'New York City', adminLevel: 5 },
      { name: 'Kings County', adminLevel: 6 },
      { name: 'Brooklyn', adminLevel: 7 }
    ]
  }
}

const toledo = {
  countryName: 'Spain',
  countryCode: 'ES',
  principalSubdivision: 'Castilla-La Mancha',
  city: 'Toledo',
  locality: 'Toledo',
  localityInfo: {
    administrative: [
      { name: 'Spain', adminLevel: 2 },
      { name: 'Castilla-La Mancha', adminLevel: 4 },
      { name: 'Toledo', adminLevel: 6 },
      { name: 'Toledo', adminLevel: 8 }
    ]
  }
}

const singapore = {
  countryName: 'Singapore',
  countryCode: 'SG',
  principalSubdivision: 'Central Singapore',
  principalSubdivisionCode: 'SG-01',
  city: 'Singapore',
  locality: 'Downtown Core',
  postcode: ''
}

const pacific = {
  countryName: '',
  countryCode: '',
  principalSubdivision: '',
  principalSubdivisionCode: '',
  city: '',
  locality: 'Polynesian Triangle',
  postcode: '',
  localityInfo: {
    informative: [
      {
        name: 'Polynesian Triangle',
        description: 'region of island groups in the Pacific Ocean'
      },
      {
        name: 'Pacific Ocean',
        description: 'ocean between Asia, Australia and the Americas'
      },
      { name: 'Etc/GMT+9', description: 'time zone' }
    ]
  }
}

describe('placeFromBigDataCloud', () => {
  it('names locality, city and country', () => {
    expect(placeFromBigDataCloud(cairo)).toEqual({
      label: 'Bulaq Abu al Ila, Cairo, Egypt',
      locality: 'Bulaq Abu al Ila',
      city: 'Cairo',
      region: 'Al Qahirah',
      regionCode: 'EG-C',
      country: 'Egypt',
      countryCode: 'EG',
      postcode: '11519',
      street: null,
      housenumber: null
    })
  })

  it('labels with the common country name and keeps the official one', () => {
    expect(
      placeFromBigDataCloud({
        countryName: 'United Kingdom of Great Britain and Northern Ireland',
        countryCode: 'GB',
        principalSubdivision: 'England',
        city: 'London',
        locality: 'Westminster'
      })
    ).toMatchObject({
      label: 'Westminster, London, United Kingdom',
      country: 'United Kingdom of Great Britain and Northern Ireland',
      countryCode: 'GB'
    })
  })

  it('drops a part that repeats an earlier one', () => {
    expect(placeFromBigDataCloud(singapore)?.label).toBe(
      'Downtown Core, Singapore'
    )
    expect(placeFromBigDataCloud(toledo)?.label).toBe('Toledo, Spain')
  })

  it('names the state or province where places are named with one', () => {
    expect(placeFromBigDataCloud(brooklyn)).toMatchObject({
      label: 'Brooklyn, New York City, New York, United States',
      city: 'New York City'
    })
    expect(
      placeFromBigDataCloud({
        countryName: 'Canada',
        countryCode: 'CA',
        principalSubdivision: 'Ontario',
        city: 'Toronto',
        locality: 'Annex'
      })?.label
    ).toBe('Annex, Toronto, Ontario, Canada')
  })

  it('names the region when nothing more specific is known', () => {
    expect(
      placeFromBigDataCloud({ ...toledo, city: '', locality: '' })?.label
    ).toBe('Castilla-La Mancha, Spain')
  })

  it('drops a city that is a neighbouring municipality', () => {
    expect(placeFromBigDataCloud(pitman)).toMatchObject({
      label: 'Pitman, New Jersey, United States',
      locality: 'Pitman',
      city: null
    })
  })

  it('drops a municipality as the city of a locality it has no entry for', () => {
    expect(placeFromBigDataCloud(oakRidge)).toMatchObject({
      label: 'Oak Ridge, Florida, United States',
      city: null
    })
  })

  it('keeps the city when there is nothing to check it against', () => {
    expect(
      placeFromBigDataCloud({ ...pitman, localityInfo: undefined })?.city
    ).toBe('Philadelphia')
  })

  it('skips missing parts', () => {
    expect(
      placeFromBigDataCloud({ countryName: 'Antarctica', countryCode: 'AQ' })
        ?.label
    ).toBe('Antarctica')
    expect(placeFromBigDataCloud({ ...cairo, locality: '' })?.label).toBe(
      'Cairo, Egypt'
    )
  })

  it('names the ocean, not the region in it, for a point with no country', () => {
    expect(placeFromBigDataCloud(pacific)).toMatchObject({
      label: 'Pacific Ocean',
      locality: null,
      country: null
    })
  })

  it('names a point with no country and no water by its locality', () => {
    expect(
      placeFromBigDataCloud({ ...pacific, localityInfo: undefined })?.label
    ).toBe('Polynesian Triangle')
  })

  it('returns null when nothing is named', () => {
    expect(placeFromBigDataCloud({ countryName: '', locality: '' })).toBeNull()
    expect(placeFromBigDataCloud({})).toBeNull()
  })

  it('ignores values that are not strings', () => {
    expect(
      placeFromBigDataCloud({ ...cairo, locality: 42, city: null })?.label
    ).toBe('Al Qahirah, Egypt')
  })
})

const options = {
  detail: 'locality' as const,
  language: 'en',
  signal: new AbortController().signal
}

describe('createBigDataCloudGeocoder', () => {
  it('sends the key in a header, never in the URL', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(cairo))
    const geocoder = createBigDataCloudGeocoder('secret-key', fetcher)

    await expect(
      geocoder.reverse({ lat: 30.0444, lon: 31.2357 }, options)
    ).resolves.toMatchObject({
      label: 'Bulaq Abu al Ila, Cairo, Egypt'
    })

    const [url, init] = fetcher.mock.calls[0] as [URL, RequestInit]
    expect(url.toString()).toBe(
      'https://api-bdc.net/data/reverse-geocode?latitude=30.0444&longitude=31.2357&localityLanguage=en'
    )
    expect(url.toString()).not.toContain('secret-key')
    expect(init.headers).toEqual({ 'x-bdc-key': 'secret-key' })
  })

  it('accepts { lat, lng } and defaults language to en when options are omitted', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(cairo))
    const geocoder = createBigDataCloudGeocoder('secret-key', fetcher)

    await expect(
      geocoder.reverse({ lat: 30.0444, lng: 31.2357 })
    ).resolves.toMatchObject({
      label: 'Bulaq Abu al Ila, Cairo, Egypt'
    })

    const [url, init] = fetcher.mock.calls[0] as [URL, RequestInit]
    expect(url.toString()).toBe(
      'https://api-bdc.net/data/reverse-geocode?latitude=30.0444&longitude=31.2357&localityLanguage=en'
    )
    expect(init.headers).toEqual({ 'x-bdc-key': 'secret-key' })
  })

  it.each([402, 403])('reports %i as unavailable', async (status) => {
    const geocoder = createBigDataCloudGeocoder(
      'k',
      vi.fn().mockResolvedValue(new Response('{}', { status }))
    )

    const lookup = geocoder.reverse({ lat: 0, lon: 0 }, options)
    await expect(lookup).rejects.toMatchObject({
      name: 'GeocodeError',
      code: 'geocoder_unavailable',
      status: 503
    })
  })

  it.each([
    [
      'a server error',
      () => Promise.resolve(new Response('', { status: 500 }))
    ],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['a timeout', () => Promise.reject(new DOMException('', 'TimeoutError'))],
    ['a body that is not JSON', () => Promise.resolve(new Response('<html>'))],
    ['a JSON array', () => Promise.resolve(Response.json([]))]
  ])('reports %s as failed', async (_case, respond) => {
    const geocoder = createBigDataCloudGeocoder('k', vi.fn(respond))
    const lookup = geocoder.reverse({ lat: 0, lon: 0 }, options)

    await expect(lookup).rejects.toBeInstanceOf(GeocodeError)
    await expect(lookup).rejects.toMatchObject({
      name: 'GeocodeError',
      code: 'geocoder_failed',
      status: 502
    })
  })
})
