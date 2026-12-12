// The offline country lookup: borders and layers are ~330 KB gzipped, so
// browser apps load it with import() on first use. Names alone are in
// 'geoswap/country/names'.
export { countryLabel } from './countryLabel'
export { lookupCountry } from './lookupCountry'
export { shortCountryName } from './names'
export type { CountryAnswer, CountryRef, DisputedArea } from './types'
