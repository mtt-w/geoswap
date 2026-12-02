import { describe, expect, it } from 'vitest'

import {
  cacheKeyFor,
  gridIdForPoint,
  isValidPoint,
  periodFor,
  periodResetsAt,
  pointForKey
} from './keys'

describe('cacheKeyFor', () => {
  it('rounds to 4 decimal places as integers', () => {
    expect(
      cacheKeyFor('bigdatacloud', 'locality', 'en', {
        lat: 30.04444,
        lon: 31.23575
      })
    ).toEqual({
      provider: 'bigdatacloud',
      detail: 'locality',
      language: 'en',
      latE4: 300444,
      lonE4: 312358
    })
  })

  it('handles negative coordinates and the antimeridian', () => {
    const key = cacheKeyFor('p', 'locality', 'en', { lat: -33.86785, lon: 180 })
    expect(key.latE4).toBe(-338678)
    expect(key.lonE4).toBe(1_800_000)
  })

  it('gives -0 and 0 the same key', () => {
    expect(gridIdForPoint({ lat: -0.00001, lon: -0 })).toBe(
      gridIdForPoint({ lat: 0, lon: 0 })
    )
  })

  it('maps a key back to its grid point', () => {
    const key = cacheKeyFor('p', 'locality', 'en', {
      lat: 51.50072,
      lon: -0.12462
    })
    expect(pointForKey(key)).toEqual({ lat: 51.5007, lon: -0.1246 })
  })
})

describe('quota periods', () => {
  it('uses the UTC calendar month', () => {
    expect(periodFor(new Date('2026-12-31T23:59:59Z'))).toBe('2026-12')
    expect(periodFor(new Date('2027-01-01T00:00:00Z'))).toBe('2027-01')
  })

  it('resets on the first of the next month, across a year end', () => {
    expect(periodResetsAt(new Date('2026-12-15T12:00:00Z'))).toBe(
      '2027-01-01T00:00:00.000Z'
    )
  })
})

describe('isValidPoint', () => {
  it.each([
    [{ lat: 90, lon: 180 }, true],
    [{ lat: -90, lon: -180 }, true],
    [{ lat: 90.1, lon: 0 }, false],
    [{ lat: 0, lon: 180.1 }, false],
    [{ lat: Number.NaN, lon: 0 }, false],
    [{ lat: 0, lon: Number.POSITIVE_INFINITY }, false]
  ])('%o is %s', (point, valid) => {
    expect(isValidPoint(point)).toBe(valid)
  })
})
