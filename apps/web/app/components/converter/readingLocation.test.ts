import { describe, expect, it } from 'vitest'

import {
  previewLocationUrlFor,
  readingLocationFrom,
  readingLocationNote,
  readingLocationUrl
} from './readingLocation'

const giza = {
  label: 'Giza, Giza Governorate, Egypt',
  locality: 'Giza',
  city: null,
  region: 'Giza Governorate',
  regionCode: 'EG-GZ',
  country: 'Egypt',
  countryCode: 'EG',
  postcode: null,
  street: null,
  housenumber: null
}

describe('readingLocationFrom', () => {
  it('reads a found place', () => {
    expect(
      readingLocationFrom(200, { place: giza, detail: 'locality' })
    ).toEqual({ status: 'found', place: giza })
  })

  it('reads a point with no named place', () => {
    expect(readingLocationFrom(200, { place: null })).toEqual({
      status: 'none'
    })
  })

  it('reads the monthly limit with its reset time', () => {
    expect(
      readingLocationFrom(429, {
        error: { code: 'quota_exceeded', resetsAt: '2027-01-01T00:00:00.000Z' }
      })
    ).toEqual({ status: 'limit', resetsAt: '2027-01-01T00:00:00.000Z' })
    expect(readingLocationFrom(429, null)).toEqual({
      status: 'limit',
      resetsAt: null
    })
  })

  it.each([
    [503, { error: { code: 'geocoder_unavailable' } }],
    [502, null],
    [403, { error: { code: 'tier_required' } }],
    [200, { place: { label: '' } }],
    [200, { place: 'Giza' }],
    [200, null]
  ])('treats %i %o as unavailable', (status, body) => {
    expect(readingLocationFrom(status, body)).toEqual({ status: 'unavailable' })
  })
})

describe('readingLocationNote', () => {
  it.each([
    [
      { status: 'found' as const, place: giza },
      'Giza, Giza Governorate, Egypt'
    ],
    [{ status: 'loading' as const }, 'Looking up…'],
    [{ status: 'none' as const }, 'No named place'],
    [{ status: 'unavailable' as const }, 'Location unavailable'],
    [{ status: 'locked' as const }, 'Available on Pro'],
    [
      { status: 'limit' as const, resetsAt: '2027-01-01T00:00:00.000Z' },
      'Location limit reached, resets 1 Jan'
    ],
    [{ status: 'limit' as const, resetsAt: 'soon' }, 'Location limit reached']
  ])('%o says %s', (location, note) => {
    expect(readingLocationNote(location)).toBe(note)
  })
})

describe('readingLocationUrl', () => {
  it('rounds to 6 decimal places', () => {
    expect(readingLocationUrl(30.04444449, -31.2)).toBe(
      '/api/reverse-geocode?lat=30.044444&lon=-31.200000'
    )
  })
})

describe('previewLocationUrlFor', () => {
  it('rounds to the preview grid and carries the token', () => {
    expect(previewLocationUrlFor('123.a-b_c')(30.04444, -31.2)).toBe(
      '/api/reverse-geocode/preview?lat=30.04&lon=-31.20&t=123.a-b_c'
    )
  })
})
