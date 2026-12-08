import { describe, expect, it, vi } from 'vitest'

import { BULK_LOCATION_POINT_CAP, MONTHLY_UNITS } from './constants'
import { gridId, gridIdForPoint, type CacheKey } from './keys'
import { reverseGeocode, reverseGeocodeMany } from './reverseGeocode.server'
import type { CachedPlace, GeocodeStore } from './store.server'
import {
  geocoderFailed,
  type GeoPoint,
  type Place,
  type ReverseGeocoder
} from './types'

const now = new Date('2026-12-15T12:00:00Z')
const account = { userId: 'user-1', tier: 'pro' }

const placeNamed = (label: string): Place => ({
  label,
  locality: label,
  city: null,
  region: null,
  regionCode: null,
  country: null,
  countryCode: null,
  postcode: null,
  street: null,
  housenumber: null
})

// The store in memory, with the same reserve-within-limit rule as the SQL.
const memoryStore = (used = 0) => {
  const units = new Map<string, number>([[`user-1:2026-12`, used]])
  const cache = new Map<string, CachedPlace>()
  const store: GeocodeStore = {
    reserve: vi.fn(async (userId, period, amount, limit) => {
      const next = (units.get(`${userId}:${period}`) ?? 0) + amount
      if (next > limit) return null
      units.set(`${userId}:${period}`, next)
      return next
    }),
    refund: vi.fn(async (userId, period, amount) => {
      const id = `${userId}:${period}`
      units.set(id, Math.max((units.get(id) ?? 0) - amount, 0))
    }),
    used: vi.fn(
      async (userId, period) => units.get(`${userId}:${period}`) ?? 0
    ),
    readCache: vi.fn(async (keys: CacheKey[]) =>
      keys.flatMap((key) => cache.get(gridId(key)) ?? [])
    ),
    writeCache: vi.fn(async (entries) => {
      for (const { key, place } of entries) {
        cache.set(gridId(key), { key, place, fetchedAt: now })
      }
    })
  }
  return {
    store,
    units: () => units.get('user-1:2026-12'),
    cache
  }
}

const fakeGeocoder = (
  answer: (point: GeoPoint) => Promise<Place | null> = async () =>
    placeNamed('Giza')
) => {
  const reverse = vi.fn(answer)
  const geocoder: ReverseGeocoder = { id: 'fake', reverse }
  return { geocoder, reverse }
}

const giza = { lat: 30.04444, lon: 31.23575 }

describe('reverseGeocode', () => {
  it('asks the provider about the grid point, caches it and charges one unit', async () => {
    const { store, units, cache } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder()

    const result = await reverseGeocode(
      { store, geocoder, now },
      account,
      giza,
      'locality'
    )

    expect(result).toEqual({
      place: placeNamed('Giza'),
      detail: 'locality',
      usage: {
        used: 1,
        limit: MONTHLY_UNITS.pro,
        resetsAt: '2027-01-01T00:00:00.000Z'
      }
    })
    expect(reverse).toHaveBeenCalledWith(
      { lat: 30.0444, lon: 31.2358 },
      expect.objectContaining({ detail: 'locality', language: 'en' })
    )
    expect(units()).toBe(1)
    expect(cache.size).toBe(1)
  })

  it('answers a fresh cache hit without the provider, and still charges', async () => {
    const { store, units } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder()
    const deps = { store, geocoder, now }

    await reverseGeocode(deps, account, giza, 'locality')
    await reverseGeocode(
      deps,
      account,
      { lat: 30.04441, lon: 31.2358 },
      'locality'
    )

    expect(reverse).toHaveBeenCalledTimes(1)
    expect(units()).toBe(2)
  })

  it('refetches a stale cache entry', async () => {
    const { store, cache } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder()

    await reverseGeocode({ store, geocoder, now }, account, giza, 'locality')
    for (const entry of cache.values()) entry.fetchedAt = new Date('2026-01-01')
    await reverseGeocode({ store, geocoder, now }, account, giza, 'locality')

    expect(reverse).toHaveBeenCalledTimes(2)
  })

  it('caches and returns a point with no named place', async () => {
    const { store } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder(async () => null)
    const deps = { store, geocoder, now }

    await expect(
      reverseGeocode(deps, account, { lat: 0, lon: -140 }, 'locality')
    ).resolves.toMatchObject({ place: null })
    await reverseGeocode(deps, account, { lat: 0, lon: -140 }, 'locality')

    expect(reverse).toHaveBeenCalledTimes(1)
  })

  it('refuses past the monthly limit without asking the provider', async () => {
    const { store } = memoryStore(MONTHLY_UNITS.pro)
    const { geocoder, reverse } = fakeGeocoder()

    await expect(
      reverseGeocode({ store, geocoder, now }, account, giza, 'locality')
    ).rejects.toMatchObject({
      code: 'quota_exceeded',
      status: 429,
      detail: {
        used: MONTHLY_UNITS.pro,
        limit: MONTHLY_UNITS.pro,
        needed: 1,
        resetsAt: '2027-01-01T00:00:00.000Z'
      }
    })
    expect(reverse).not.toHaveBeenCalled()
  })

  it('gives a free or unknown tier no units', async () => {
    const { store } = memoryStore()
    const { geocoder } = fakeGeocoder()

    for (const tier of ['free', 'gold']) {
      await expect(
        reverseGeocode(
          { store, geocoder, now },
          { userId: 'user-1', tier },
          giza,
          'locality'
        )
      ).rejects.toMatchObject({ code: 'quota_exceeded' })
    }
  })

  it('refunds the unit when the provider fails', async () => {
    const { store, units, cache } = memoryStore(5)
    const { geocoder } = fakeGeocoder(async () => {
      throw geocoderFailed()
    })

    await expect(
      reverseGeocode({ store, geocoder, now }, account, giza, 'locality')
    ).rejects.toMatchObject({ code: 'geocoder_failed', status: 502 })
    expect(units()).toBe(5)
    expect(cache.size).toBe(0)
  })

  it('treats an unexpected provider error as a failure', async () => {
    const { store } = memoryStore()
    const { geocoder } = fakeGeocoder(async () => {
      throw new Error('boom')
    })

    await expect(
      reverseGeocode({ store, geocoder, now }, account, giza, 'locality')
    ).rejects.toMatchObject({ code: 'geocoder_failed' })
  })

  it('is unavailable without charging when no provider is configured', async () => {
    const { store, units } = memoryStore()

    await expect(
      reverseGeocode({ store, geocoder: null, now }, account, giza, 'locality')
    ).rejects.toMatchObject({ code: 'geocoder_unavailable', status: 503 })
    expect(units()).toBe(0)
  })

  it('still answers when the cache write fails', async () => {
    const { store } = memoryStore()
    vi.mocked(store.writeCache).mockRejectedValueOnce(new Error('db down'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { geocoder } = fakeGeocoder()

    await expect(
      reverseGeocode({ store, geocoder, now }, account, giza, 'locality')
    ).resolves.toMatchObject({ place: placeNamed('Giza') })
    log.mockRestore()
  })
})

describe('reverseGeocodeMany', () => {
  const points = [
    { lat: 30.0444, lon: 31.2357 },
    { lat: 30.04441, lon: 31.23571 }, // same grid point as the first
    { lat: 31.2001, lon: 29.9187 },
    { lat: 0, lon: -140 }
  ]

  it('deduplicates on the grid and charges each distinct point once', async () => {
    const { store, units } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder(async (point) =>
      point.lon === -140 ? null : placeNamed(`${point.lat}`)
    )

    const { outcomes, usage } = await reverseGeocodeMany(
      { store, geocoder, now },
      account,
      points,
      'locality'
    )

    expect(reverse).toHaveBeenCalledTimes(3)
    expect(units()).toBe(3)
    expect(usage?.used).toBe(3)
    expect(outcomes.get(gridIdForPoint(points[1]!))).toEqual({
      status: 'ok',
      place: placeNamed('30.0444')
    })
    expect(outcomes.get(gridIdForPoint(points[3]!))).toEqual({
      status: 'ok',
      place: null
    })
  })

  it('answers cached points from the cache', async () => {
    const { store } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder()
    const deps = { store, geocoder, now }

    await reverseGeocode(deps, account, points[0]!, 'locality')
    reverse.mockClear()
    await reverseGeocodeMany(deps, account, points, 'locality')

    expect(reverse).toHaveBeenCalledTimes(2)
  })

  it('marks and refunds the points the provider cannot answer', async () => {
    const { store, units } = memoryStore()
    const { geocoder } = fakeGeocoder(async (point) => {
      if (point.lat === 0) throw geocoderFailed()
      return placeNamed('ok')
    })

    const { outcomes, usage } = await reverseGeocodeMany(
      { store, geocoder, now },
      account,
      points,
      'locality'
    )

    expect(outcomes.get(gridIdForPoint(points[3]!))).toEqual({
      status: 'failed'
    })
    expect(units()).toBe(2)
    expect(usage?.used).toBe(2)
  })

  it('keeps at most six provider calls in flight', async () => {
    const { store } = memoryStore()
    let inFlight = 0
    let peak = 0
    const { geocoder } = fakeGeocoder(async () => {
      inFlight++
      peak = Math.max(peak, inFlight)
      await new Promise((resolve) => setTimeout(resolve, 1))
      inFlight--
      return null
    })
    const many = Array.from({ length: 40 }, (_, i) => ({ lat: i, lon: i }))

    await reverseGeocodeMany(
      { store, geocoder, now },
      account,
      many,
      'locality'
    )

    expect(peak).toBe(6)
  })

  it('refuses more distinct points than the cap before charging', async () => {
    const { store, units } = memoryStore()
    const { geocoder, reverse } = fakeGeocoder()
    const many = Array.from(
      { length: BULK_LOCATION_POINT_CAP + 1 },
      (_, i) => ({
        lat: i / 100,
        lon: 0
      })
    )

    await expect(
      reverseGeocodeMany({ store, geocoder, now }, account, many, 'locality')
    ).rejects.toMatchObject({
      code: 'location_cap_exceeded',
      status: 413,
      detail: {
        cap: BULK_LOCATION_POINT_CAP,
        points: BULK_LOCATION_POINT_CAP + 1
      }
    })
    expect(units()).toBe(0)
    expect(reverse).not.toHaveBeenCalled()
  })

  it('refuses the whole file when the remaining units are too few', async () => {
    const { store, units } = memoryStore(MONTHLY_UNITS.pro - 2)
    const { geocoder, reverse } = fakeGeocoder()

    await expect(
      reverseGeocodeMany({ store, geocoder, now }, account, points, 'locality')
    ).rejects.toMatchObject({ code: 'quota_exceeded', detail: { needed: 3 } })
    expect(units()).toBe(MONTHLY_UNITS.pro - 2)
    expect(reverse).not.toHaveBeenCalled()
  })

  it('marks every point failed, without charging, when no provider is configured', async () => {
    const { store, units } = memoryStore()

    const { outcomes, usage } = await reverseGeocodeMany(
      { store, geocoder: null, now },
      account,
      points,
      'locality'
    )

    expect([...outcomes.values()]).toEqual([
      { status: 'failed' },
      { status: 'failed' },
      { status: 'failed' }
    ])
    expect(usage).toBeNull()
    expect(units()).toBe(0)
  })

  it('charges nothing for no points', async () => {
    const { store } = memoryStore()
    const { geocoder } = fakeGeocoder()

    await expect(
      reverseGeocodeMany({ store, geocoder, now }, account, [], 'locality')
    ).resolves.toEqual({ outcomes: new Map(), usage: null })
    expect(store.reserve).not.toHaveBeenCalled()
  })
})
