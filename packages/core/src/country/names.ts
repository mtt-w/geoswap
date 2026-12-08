// Country names as labels show them. Shared by the offline country lookup
// and the web app's Pro place labels, so a country reads the same in both.
// Kept apart from the lookup, so importing names doesn't load its data.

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
// locale data: "United Kingdom" for GB, where a provider says "United
// Kingdom of Great Britain and Northern Ireland". Falls back to the given
// name when there is no usable code.
export function shortCountryName(place: {
  country: string | null
  countryCode: string | null
}): string | null {
  const code = place.countryCode?.trim().toUpperCase()

  if (code && /^[A-Z]{2}$/.test(code)) {
    const override = countryNameOverrides[code]
    if (override) return override

    try {
      const name = englishRegionNames()?.of(code)
      if (name && name !== code) return name
    } catch {
      // An unknown code: use the given name.
    }
  }

  return place.country
}
