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
  localityInfo?: { informative?: unknown }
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
  const city = text(body.city)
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

  return {
    ...emptyPlace(joinLabel([locality, city, region, countryName])),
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
    async reverse(point: GeoPoint, options: ReverseGeocodeOptions) {
      const url = new URL(endpoint)
      url.searchParams.set('latitude', String(point.lat))
      url.searchParams.set('longitude', String(point.lon))
      url.searchParams.set('localityLanguage', options.language)

      let response: Response
      try {
        // The key travels in a header so it never appears in a logged URL.
        response = await fetcher(url, {
          headers: { 'x-bdc-key': apiKey },
          signal: options.signal
        })
      } catch {
        throw geocoderFailed()
      }

      // 402 and 403 mean the key is wrong or the account's monthly quota is
      // spent: nothing a retry will fix.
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
