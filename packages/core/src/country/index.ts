// The offline country lookup: the Low location level, for everyone. It
// carries about 330 KB gzipped of borders and layers, so apps load it with
// import() on first use. Names alone are in '@geoswap/core/country/names'.
export { countryLabel } from './countryLabel'
export { lookupCountry } from './lookupCountry'
export type { CountryAnswer, CountryRef, DisputedArea } from './types'
