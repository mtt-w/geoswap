import type { Tier } from '@/lib/entitlements.server'

import type { LocationDetail } from './types'

// Location units each tier may spend per calendar month (UTC). Every lookup
// is charged, cached or not, so the count is predictable. A starting value:
// revisit with real usage.
export const MONTHLY_UNITS: Record<Tier, number> = {
  free: 0,
  pro: 10_000,
  team: 10_000
}

// Units one lookup costs at each detail level. Street level will weigh more.
export const DETAIL_WEIGHT: Record<LocationDetail, number> = {
  locality: 1
}

// Lookups are cached and sent to the provider at this many decimal places
// (about 11 m).
export const CACHE_DECIMALS = 4
export const CACHE_MAX_AGE_DAYS = 180

// The only language until locale support lands. Part of the cache key.
export const LOCATION_LANGUAGE = 'en'

// Distinct points one bulk file may look up. BigDataCloud has no batch
// endpoint and bulk requests are synchronous.
export const BULK_LOCATION_POINT_CAP = 1_000

export const UPSTREAM_TIMEOUT_MS = 5_000

// Workers allows six outbound connections waiting for response headers.
export const UPSTREAM_CONCURRENCY = 6
