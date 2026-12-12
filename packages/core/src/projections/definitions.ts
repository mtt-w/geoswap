import { crsDefinitions } from './crsDefinitions'
import type { CrsDefinition } from './types'

// The curated projected coordinate systems. Projecting a point needs proj4,
// which lives in ./toProjected (re-exported from geoswap/projections) so
// callers that only inspect definitions or search codes don't load proj4.
export { crsDefinitions }
export type { CrsDefinition } from './types'

export const findCrs = (code: number): CrsDefinition | undefined =>
  crsDefinitions.find((definition) => definition.code === code)

const withoutDatum = (name: string) => {
  const at = name.indexOf(' / ')

  return at === -1 ? name : name.slice(at + 3)
}

// Short names that more than one curated system has, such as "MGA zone 55"
// on both GDA94 and GDA2020.
const sharedShortNames = new Set(
  crsDefinitions
    .map(({ name }) => withoutDatum(name))
    .filter((short, index, all) => all.indexOf(short) !== index)
)

// EPSG's name without its datum, such as "British National Grid" for
// "OSGB36 / British National Grid". Names with no datum stay whole, and so do
// names that would be the same as another system's without it.
export const crsShortName = ({ name }: Pick<CrsDefinition, 'name'>) => {
  const short = withoutDatum(name)

  return sharedShortNames.has(short) ? name : short
}

// Whether a point is in the system's area of use, which may cross the
// antimeridian.
export const isInCrsBounds = (
  { bounds: [west, south, east, north] }: Pick<CrsDefinition, 'bounds'>,
  lat: number,
  lng: number
) => {
  if (lat < south || lat > north) return false

  return west <= east ? lng >= west && lng <= east : lng >= west || lng <= east
}
