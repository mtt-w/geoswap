import { CACHE_DECIMALS } from './constants'
import { GeocodeError, type GeoPoint, type LocationDetail } from './types'

const scale = 10 ** CACHE_DECIMALS

export interface CacheKey {
  provider: string
  detail: LocationDetail
  language: string
  latE4: number
  lonE4: number
}

// Rounds a point to the cache grid. -0 becomes 0 so a point on the equator
// or prime meridian has one key.
export const cacheKeyFor = (
  provider: string,
  detail: LocationDetail,
  language: string,
  point: GeoPoint
): CacheKey => ({
  provider,
  detail,
  language,
  latE4: Math.round(point.lat * scale) + 0,
  lonE4: Math.round(point.lon * scale) + 0
})

// The grid point a key stands for: what the provider is asked about.
export const pointForKey = (key: CacheKey): GeoPoint => ({
  lat: key.latE4 / scale,
  lon: key.lonE4 / scale
})

// Identifies a point on the grid, for deduplication and lookups by point.
export const gridId = (key: Pick<CacheKey, 'latE4' | 'lonE4'>) =>
  `${key.latE4},${key.lonE4}`

export const gridIdForPoint = (point: GeoPoint) =>
  gridId(cacheKeyFor('', 'locality', '', point))

// The quota period a moment falls in: its UTC calendar month.
export const periodFor = (now: Date) => now.toISOString().slice(0, 7)

// When the quota period containing `now` ends: the first of the next UTC
// month.
export const periodResetsAt = (now: Date) =>
  new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  ).toISOString()

export const isValidPoint = (point: GeoPoint) =>
  Number.isFinite(point.lat) &&
  Number.isFinite(point.lon) &&
  Math.abs(point.lat) <= 90 &&
  Math.abs(point.lon) <= 180

// Number('') is 0, so an empty parameter must be rejected explicitly.
const coordinateParam = (params: URLSearchParams, name: string) => {
  const raw = params.get(name)?.trim()
  return raw ? Number(raw) : Number.NaN
}

// The lat and lon query parameters of a lookup request, validated.
export function pointFromSearchParams(params: URLSearchParams): GeoPoint {
  const point = {
    lat: coordinateParam(params, 'lat'),
    lon: coordinateParam(params, 'lon')
  }

  if (!isValidPoint(point)) {
    throw new GeocodeError(
      'invalid_request',
      'Give lat between -90 and 90 and lon between -180 and 180.',
      422
    )
  }

  return point
}
