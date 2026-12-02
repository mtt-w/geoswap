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
    informative: [
      { name: 'Africa', description: 'continent' },
      {
        name: 'Bulaq Abu al Ila',
        description: 'urban district of Cairo, Egypt'
      }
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
  it('names locality, city, region and country', () => {
    expect(placeFromBigDataCloud(cairo)).toEqual({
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
      label: 'Westminster, London, England, United Kingdom',
      country: 'United Kingdom of Great Britain and Northern Ireland',
      countryCode: 'GB'
    })
  })

  it('drops a part that repeats an earlier one', () => {
    expect(placeFromBigDataCloud(singapore)?.label).toBe(
      'Downtown Core, Singapore, Central Singapore'
    )
  })

  it('skips missing parts', () => {
    expect(
      placeFromBigDataCloud({ countryName: 'Antarctica', countryCode: 'AQ' })
        ?.label
    ).toBe('Antarctica')
    expect(placeFromBigDataCloud({ ...cairo, locality: '' })?.label).toBe(
      'Cairo, Al Qahirah, Egypt'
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
      label: 'Bulaq Abu al Ila, Cairo, Al Qahirah, Egypt'
    })

    const [url, init] = fetcher.mock.calls[0] as [URL, RequestInit]
    expect(url.toString()).toBe(
      'https://api-bdc.net/data/reverse-geocode?latitude=30.0444&longitude=31.2357&localityLanguage=en'
    )
    expect(url.toString()).not.toContain('secret-key')
    expect(init.headers).toEqual({ 'x-bdc-key': 'secret-key' })
  })

  it.each([402, 403])('reports %i as unavailable', async (status) => {
    const geocoder = createBigDataCloudGeocoder(
      'k',
      vi.fn().mockResolvedValue(new Response('{}', { status }))
    )

    await expect(
      geocoder.reverse({ lat: 0, lon: 0 }, options)
    ).rejects.toMatchObject({ code: 'geocoder_unavailable', status: 503 })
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
      code: 'geocoder_failed',
      status: 502
    })
  })
})
