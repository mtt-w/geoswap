// Joins the parts into a label, skipping empty and repeated parts (a
// city-state's city and country match).
export const joinLabel = (parts: Array<string | null>) =>
  [...new Set(parts.filter((part): part is string => part !== null))].join(', ')

// Shared with the offline country lookup, so a country reads the same in
// both.
export { shortCountryName } from '@geoswap/core/country/names'
