import type { Place } from './types'

// Joins the parts into a label, skipping empty and repeated parts (a
// city-state's city and country match).
export const joinLabel = (parts: Array<string | null>) =>
  [...new Set(parts.filter((part): part is string => part !== null))].join(', ')

// Names that read oddly in a label as the runtime gives them ("Congo -
// Kinshasa", "Hong Kong SAR China").
const countryNameOverrides: Record<string, string> = {
  CD: 'DR Congo',
  CG: 'Congo',
  HK: 'Hong Kong',
  MM: 'Myanmar',
  MO: 'Macao',
  PS: 'Palestine'
}

let regionNames: Intl.DisplayNames | null | undefined

const englishRegionNames = () => {
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region' })
    } catch {
      regionNames = null
    }
  }
  return regionNames
}

// The country's common English name, from its ISO code and the runtime's
// locale data: "United Kingdom" for GB, where the provider says "United
// Kingdom of Great Britain and Northern Ireland". Falls back to the
// provider's name when there is no usable code.
export function shortCountryName(
  place: Pick<Place, 'country' | 'countryCode'>
): string | null {
  const code = place.countryCode?.trim().toUpperCase()

  if (code && /^[A-Z]{2}$/.test(code)) {
    const override = countryNameOverrides[code]
    if (override) return override

    try {
      const name = englishRegionNames()?.of(code)
      if (name && name !== code) return name
    } catch {
      // An unknown code: use the provider's name.
    }
  }

  return place.country
}

const withCountry = (name: string, country: string | null) =>
  country && country !== name ? `${name}, ${country}` : name

// The homepage preview's short label: "Cairo, Egypt". Without a city and
// country it falls back to the locality ("Siwa, Egypt"), then the city
// alone, the region ("Al Qahirah, Egypt"), the country alone, and finally
// the provider's own label, which is how a body of water ("Pacific Ocean")
// is named. A city-state names itself once: "Singapore".
export function previewLabel(place: Place): string {
  const { city, locality, region } = place
  const country = shortCountryName(place)

  if (city && country) return withCountry(city, country)
  if (locality) return withCountry(locality, country)
  if (city) return city
  if (region) return withCountry(region, country)
  return country ?? place.label
}

// A place cut down for the homepage preview: a short label, and no
// district, postcode or anything street-level, which are Pro.
export function cityLevelPlace(place: Place | null): Place | null {
  if (!place) return null

  return {
    ...place,
    label: previewLabel(place),
    locality: null,
    city: place.city ?? place.locality,
    postcode: null,
    street: null,
    housenumber: null
  }
}
