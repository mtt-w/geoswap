import { normalizeTier } from '@/lib/entitlements.server'
import { logServerError } from '@/lib/logError.server'

import {
  BULK_LOCATION_POINT_CAP,
  CACHE_MAX_AGE_DAYS,
  DETAIL_WEIGHT,
  LOCATION_LANGUAGE,
  MONTHLY_UNITS,
  PREVIEW_DECIMALS,
  PREVIEW_MONTHLY_UNITS,
  UPSTREAM_CONCURRENCY,
  UPSTREAM_TIMEOUT_MS
} from './constants'
import {
  cacheKeyFor,
  gridId,
  periodFor,
  periodResetsAt,
  pointForKey,
  type CacheKey
} from './keys'
import { cityLevelPlace } from './place'
import type { CachedPlace, GeocodeStore } from './store.server'
import {
  GeocodeError,
  geocoderFailed,
  geocoderUnavailable,
  type GeoPoint,
  type LocationDetail,
  type LocationUsage,
  type Place,
  type ReverseGeocoder
} from './types'

export interface LookupDeps {
  store: GeocodeStore
  geocoder: ReverseGeocoder | null
  now?: Date
}

export interface LookupAccount {
  userId: string
  tier: string
}

export type LocationOutcome =
  | { status: 'ok'; place: Place | null }
  | { status: 'failed' }

const READ_CHUNK = 500
const maxAgeMs = CACHE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000

const isFresh = (entry: CachedPlace, now: Date) =>
  now.getTime() - entry.fetchedAt.getTime() < maxAgeMs

const limitFor = (tier: string) => MONTHLY_UNITS[normalizeTier(tier)]

const usageFor = (used: number, limit: number, now: Date): LocationUsage => ({
  used,
  limit,
  resetsAt: periodResetsAt(now)
})

async function reserveOrThrow(
  store: GeocodeStore,
  account: LookupAccount,
  units: number,
  now: Date
): Promise<LocationUsage> {
  const period = periodFor(now)
  const limit = limitFor(account.tier)
  const used = await store.reserve(account.userId, period, units, limit)

  if (used === null) {
    const current = await store.used(account.userId, period)
    throw new GeocodeError(
      'quota_exceeded',
      'You have used all of this month’s location lookups.',
      429,
      { ...usageFor(current, limit, now), needed: units }
    )
  }

  return usageFor(used, limit, now)
}

// Asks the provider about the key's grid point, with a timeout. Throws
// GeocodeError when the provider cannot answer.
const askProvider = (
  geocoder: ReverseGeocoder,
  key: CacheKey
): Promise<Place | null> =>
  geocoder.reverse(pointForKey(key), {
    detail: key.detail,
    language: key.language,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
  })

// A cache write that fails costs a later lookup, not this one.
async function writeCacheQuietly(
  store: GeocodeStore,
  entries: Array<{ key: CacheKey; place: Place | null }>
) {
  try {
    await store.writeCache(entries)
  } catch (error) {
    logServerError(error, { event: 'Location cache write failed' })
  }
}

// One location lookup: charge the user, answer from the cache when it is
// fresh, otherwise ask the provider and cache its answer. A provider failure
// refunds the charge.
export async function reverseGeocode(
  deps: LookupDeps,
  account: LookupAccount,
  point: GeoPoint,
  detail: LocationDetail
): Promise<{
  place: Place | null
  detail: LocationDetail
  usage: LocationUsage
}> {
  const { store, geocoder } = deps
  const now = deps.now ?? new Date()

  if (!geocoder) throw geocoderUnavailable()

  const units = DETAIL_WEIGHT[detail]
  const usage = await reserveOrThrow(store, account, units, now)
  const key = cacheKeyFor(geocoder.id, detail, LOCATION_LANGUAGE, point)
  const [cached] = await store.readCache([key])

  if (cached && isFresh(cached, now)) {
    return { place: cached.place, detail, usage }
  }

  let place: Place | null
  try {
    place = await askProvider(geocoder, key)
  } catch (error) {
    await store.refund(account.userId, periodFor(now), units)
    if (error instanceof GeocodeError) throw error
    throw geocoderFailed()
  }

  await writeCacheQuietly(store, [{ key, place }])

  return { place, detail, usage }
}

// Runs tasks with at most `limit` in flight.
async function eachLimited<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<void>
) {
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++] as T
      await task(item)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  )
}

// Location lookups for many points at once (a bulk file). Points are
// deduplicated on the cache grid and each distinct point is charged once,
// up front. Points the provider cannot answer come back as failed and are
// refunded. Outcomes are keyed by gridIdForPoint.
export async function reverseGeocodeMany(
  deps: LookupDeps,
  account: LookupAccount,
  points: GeoPoint[],
  detail: LocationDetail
): Promise<{
  outcomes: Map<string, LocationOutcome>
  usage: LocationUsage | null
}> {
  const { store, geocoder } = deps
  const now = deps.now ?? new Date()
  const outcomes = new Map<string, LocationOutcome>()
  const providerId = geocoder?.id ?? 'unconfigured'
  const keys = [
    ...new Map(
      points.map((point) => {
        const key = cacheKeyFor(providerId, detail, LOCATION_LANGUAGE, point)
        return [gridId(key), key] as const
      })
    ).values()
  ]

  if (keys.length > BULK_LOCATION_POINT_CAP) {
    throw new GeocodeError(
      'location_cap_exceeded',
      `Location lookups are limited to ${BULK_LOCATION_POINT_CAP.toLocaleString('en-US')} distinct points per file.`,
      413,
      { cap: BULK_LOCATION_POINT_CAP, points: keys.length }
    )
  }

  if (keys.length === 0) return { outcomes, usage: null }

  if (!geocoder) {
    for (const key of keys) outcomes.set(gridId(key), { status: 'failed' })
    return { outcomes, usage: null }
  }

  const weight = DETAIL_WEIGHT[detail]
  const usage = await reserveOrThrow(store, account, keys.length * weight, now)

  for (let start = 0; start < keys.length; start += READ_CHUNK) {
    const cached = await store.readCache(keys.slice(start, start + READ_CHUNK))
    for (const entry of cached) {
      if (isFresh(entry, now)) {
        outcomes.set(gridId(entry.key), { status: 'ok', place: entry.place })
      }
    }
  }

  const misses = keys.filter((key) => !outcomes.has(gridId(key)))
  const fetched: Array<{ key: CacheKey; place: Place | null }> = []

  await eachLimited(misses, UPSTREAM_CONCURRENCY, async (key) => {
    try {
      const place = await askProvider(geocoder, key)
      outcomes.set(gridId(key), { status: 'ok', place })
      fetched.push({ key, place })
    } catch {
      outcomes.set(gridId(key), { status: 'failed' })
    }
  })

  const failed = misses.length - fetched.length
  if (failed > 0) {
    await store.refund(account.userId, periodFor(now), failed * weight)
    usage.used -= failed * weight
  }

  await writeCacheQuietly(store, fetched)

  return { outcomes, usage }
}

export type PreviewEnvironment = keyof typeof PREVIEW_MONTHLY_UNITS

const previewScale = 10 ** PREVIEW_DECIMALS

// The homepage preview for visitors who are not signed in. The point is
// rounded to about 1.1 km and the answer cut to city level, so nothing
// finer than a city leaves the cache. Cached answers are free; a provider
// lookup draws on the environment's shared monthly pool and is refunded if
// the provider fails. It shares the cache with Pro lookups: the provider's
// answer for a grid point is the same whoever asks.
export async function previewGeocode(
  deps: LookupDeps,
  environment: PreviewEnvironment,
  point: GeoPoint
): Promise<{ place: Place | null }> {
  const { store, geocoder } = deps
  const now = deps.now ?? new Date()

  if (!geocoder) throw geocoderUnavailable()

  const key = cacheKeyFor(geocoder.id, 'locality', LOCATION_LANGUAGE, {
    lat: Math.round(point.lat * previewScale) / previewScale,
    lon: Math.round(point.lon * previewScale) / previewScale
  })
  const [cached] = await store.readCache([key])

  if (cached && isFresh(cached, now)) {
    return { place: cityLevelPlace(cached.place) }
  }

  const pool = `homepage:${environment}`
  const period = periodFor(now)
  const reserved = await store.reservePool(
    pool,
    period,
    1,
    PREVIEW_MONTHLY_UNITS[environment]
  )

  if (reserved === null) {
    throw new GeocodeError(
      'preview_unavailable',
      'Place names are unavailable right now.',
      503
    )
  }

  let place: Place | null
  try {
    place = await askProvider(geocoder, key)
  } catch (error) {
    await store.refundPool(pool, period, 1)
    if (error instanceof GeocodeError) throw error
    throw geocoderFailed()
  }

  await writeCacheQuietly(store, [{ key, place }])

  return { place: cityLevelPlace(place) }
}
