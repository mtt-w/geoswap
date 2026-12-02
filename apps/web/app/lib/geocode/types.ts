// How specific a reverse geocoding answer is. Only locality exists today;
// 'street' joins with a street-level provider.
export const locationDetails = ['locality'] as const
export type LocationDetail = (typeof locationDetails)[number]

export interface GeoPoint {
  lat: number
  lon: number
}

// A named place for a coordinate. Every field a provider cannot supply is
// null; street and housenumber stay null until the street-level tier.
export interface Place {
  label: string
  // The most specific named area: a district, suburb, town or village.
  locality: string | null
  // The city around the locality, when there is one.
  city: string | null
  region: string | null
  regionCode: string | null
  country: string | null
  countryCode: string | null
  postcode: string | null
  street: string | null
  housenumber: string | null
}

export interface ReverseGeocodeOptions {
  detail: LocationDetail
  language: string
  signal: AbortSignal
}

// One reverse geocoding provider. It returns null when the point has no
// named place, and throws GeocodeError when it cannot answer.
export interface ReverseGeocoder {
  id: string
  reverse(
    point: GeoPoint,
    options: ReverseGeocodeOptions
  ): Promise<Place | null>
}

export interface LocationUsage {
  used: number
  limit: number
  resetsAt: string
}

export class GeocodeError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public detail: Record<string, unknown> = {}
  ) {
    super(message)
  }
}

export const geocoderUnavailable = () =>
  new GeocodeError(
    'geocoder_unavailable',
    'Location lookup is unavailable right now.',
    503
  )

export const geocoderFailed = () =>
  new GeocodeError(
    'geocoder_failed',
    'Could not look up this location. Try again shortly.',
    502
  )
