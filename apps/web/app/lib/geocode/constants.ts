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

// The homepage preview for visitors who are not signed in. Points are
// rounded to this many decimal places (about 1.1 km) before anything else,
// so answers stay city-level and nearby points share a cache entry.
export const PREVIEW_DECIMALS = 2

// Provider lookups the homepage preview may make per calendar month (UTC),
// shared by every visitor in that environment. Cached answers are free.
export const PREVIEW_MONTHLY_UNITS = {
  production: 5_000,
  preview: 500,
  local: 500
} as const

// How long a homepage preview token stays valid.
export const PREVIEW_TOKEN_TTL_SECONDS = 60 * 60

// Workers allows six outbound connections waiting for response headers.
export const UPSTREAM_CONCURRENCY = 6
