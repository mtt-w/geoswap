import { joinLabel, shortCountryName } from './place'
import {
  geocoderFailed,
  geocoderUnavailable,
  type GeoPoint,
  type Place,
  type ReverseGeocodeOptions,
  type ReverseGeocoder
} from './types'

const endpoint = 'https://api-bdc.net/data/reverse-geocode'

interface LocalityInfoEntry {
  name?: unknown
  description?: unknown
  adminLevel?: unknown
}

// The fields of BigDataCloud's reverse geocoding response that GeoSwap
// reads. Any of them may be missing or an empty string.
export interface BigDataCloudResponse {
  city?: unknown
  locality?: unknown
  principalSubdivision?: unknown
  principalSubdivisionCode?: unknown
  countryName?: unknown
  countryCode?: unknown
  postcode?: unknown
  localityInfo?: { administrative?: unknown; informative?: unknown }
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null

const waterNamePattern = /\b(ocean|sea|gulf|bay|strait|channel)\b/i
const waterDescriptionPattern = /^(ocean|sea|marginal sea|gulf|bay|strait)\b/i

// A body of water the point falls in, for points with no country. Only an
// entry that is itself water counts: an ocean point's locality can be a
// region such as "Polynesian Triangle", described as "… in the Pacific
// Ocean".
const waterName = (informative: unknown): string | null => {
  if (!Array.isArray(informative)) return null

  for (const entry of informative as LocalityInfoEntry[]) {
    const name = text(entry?.name)
    const description = text(entry?.description) ?? ''
    if (
      name &&
      (waterNamePattern.test(name) || waterDescriptionPattern.test(description))
    ) {
      return name
    }
  }

  return null
}

// OpenStreetMap's admin level for a municipality: a city, town or borough.
const municipalLevel = 8

// The admin levels BigDataCloud lists for a name, deepest last.
const adminLevelsOf = (administrative: unknown, name: string): number[] =>
  Array.isArray(administrative)
    ? (administrative as LocalityInfoEntry[])
        .filter(
          (entry) =>
            text(entry?.name) === name && typeof entry.adminLevel === 'number'
        )
        .map((entry) => entry.adminLevel as number)
    : []

// BigDataCloud's city, when the locality is in it. For a suburb it can
// name a neighbouring city instead: Pitman, a New Jersey borough, comes back
// with the city Philadelphia, a municipality of the same level in another
// state, and Oak Ridge, outside Orlando's city limits, with Orlando. So the
// city is kept when the locality is an administrative area under it
// (Brooklyn in New York City), or, for a locality it has no administrative
// entry for (a Cairo district), when the city spans more than a
// municipality (Cairo, a governorate-level city).
const cityAroundLocality = (
  city: string | null,
  locality: string | null,
  administrative: unknown
): string | null => {
  if (!city || !locality || city === locality) return city

  const cityLevels = adminLevelsOf(administrative, city)
  // Nothing to check the city against.
  if (cityLevels.length === 0) return city
  const cityLevel = Math.min(...cityLevels)

  const localityLevels = adminLevelsOf(administrative, locality)
  if (localityLevels.length > 0) {
    return Math.max(...localityLevels) > cityLevel ? city : null
  }
  return cityLevel < municipalLevel ? city : null
}

// Countries whose places are named with their state or province: "Pitman,
// New Jersey". Elsewhere the region is left out of the label unless there
// is nothing more specific ("Toledo, Spain", not "Toledo, Castilla-La
// Mancha, Spain").
const regionNamingCountries = new Set(['AU', 'CA', 'US'])

const emptyPlace = (label: string): Place => ({
  label,
  locality: null,
  city: null,
  region: null,
  regionCode: null,
  country: null,
  countryCode: null,
  postcode: null,
  street: null,
  housenumber: null
})

export function placeFromBigDataCloud(
  body: BigDataCloudResponse
): Place | null {
  // BigDataCloud's locality is the most specific named area: a city
  // district, suburb, town or village. City is the city around it, when
  // there is one.
  const locality = text(body.locality)
  const city = cityAroundLocality(
    text(body.city),
    locality,
    body.localityInfo?.administrative
  )
  const region = text(body.principalSubdivision)
  const country = text(body.countryName)

  if (!country) {
    const water = waterName(body.localityInfo?.informative)
    if (water) return emptyPlace(water)
    if (!locality && !city && !region) return null
  }

  const countryCode = text(body.countryCode)
  // The label uses the common English name ("United Kingdom"); the country
  // field keeps BigDataCloud's official one.
  const countryName = shortCountryName({ country, countryCode })
  const labelRegion =
    (countryCode && regionNamingCountries.has(countryCode)) ||
    (!locality && !city)
      ? region
      : null

  return {
    ...emptyPlace(joinLabel([locality, city, labelRegion, countryName])),
    locality,
    city,
    region,
    regionCode: text(body.principalSubdivisionCode),
    country,
    countryCode,
    postcode: text(body.postcode)
  }
}

export function createBigDataCloudGeocoder(
  apiKey: string,
  fetcher: typeof fetch = fetch
): ReverseGeocoder {
  return {
    id: 'bigdatacloud',
    async reverse(point: GeoPoint, options?: ReverseGeocodeOptions) {
      const lon = 'lng' in point ? point.lng : point.lon
      const language = options?.language ?? 'en'
      const url = new URL(endpoint)
      url.searchParams.set('latitude', String(point.lat))
      url.searchParams.set('longitude', String(lon))
      url.searchParams.set('localityLanguage', language)

      let response: Response
      try {
        // The key travels in a header so it never appears in a logged URL.
        response = await fetcher(url, {
          headers: { 'x-bdc-key': apiKey },
          signal: options?.signal
        })
      } catch {
        throw geocoderFailed()
      }

      // 402 and 403 mean the key is wrong or the account's quota is spent:
      // nothing a retry will fix.
      if (response.status === 402 || response.status === 403) {
        throw geocoderUnavailable()
      }
      if (!response.ok) throw geocoderFailed()

      let body: unknown
      try {
        body = await response.json()
      } catch {
        throw geocoderFailed()
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw geocoderFailed()
      }

      return placeFromBigDataCloud(body as BigDataCloudResponse)
    }
  }
}
