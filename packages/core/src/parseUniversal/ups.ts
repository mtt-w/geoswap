/**
 * Universal Polar Stereographic (UPS) and polar MGRS, which cover the
 * latitudes UTM leaves out: north of 84°N and south of 80°S.
 *
 * geodesy has no UPS, so the projection is the ellipsoidal polar
 * stereographic of EPSG:32661 / EPSG:32761 on WGS 84, and the MGRS letters
 * follow NGA's polar grid (the same tables GeographicLib uses).
 */

const A = 6378137
const F = 1 / 298.257223563
const E = Math.sqrt(F * (2 - F))
const K0 = 0.994
const FALSE_ORIGIN = 2_000_000
const C = Math.sqrt((1 + E) ** (1 + E) * (1 - E) ** (1 - E))
const TILE = 100_000

// UPS overlaps UTM by half a degree, as GeographicLib allows.
const UPS_NORTH_MIN_LAT = 83.5
const UPS_SOUTH_MAX_LAT = -79.5

export type UpsZone = 'A' | 'B' | 'Y' | 'Z'

export interface UpsCoordinate {
  zone: UpsZone
  easting: number
  northing: number
}

const isNorthZone = (zone: UpsZone) => zone === 'Y' || zone === 'Z'

const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI
const roundToMicrometre = (metres: number) => Number(metres.toFixed(6))

// Grid limits in 100 km tiles, from GeographicLib's MGRS: the polar MGRS
// squares span these, and UPS readings may stray one tile past them.
const minTile = (north: boolean) => (north ? 13 : 8)
const maxTile = (north: boolean) => (north ? 27 : 32)

/** True for a latitude in a UPS polar cap. */
export function isUpsLatitude(lat: number): boolean {
  return lat >= UPS_NORTH_MIN_LAT || lat <= UPS_SOUTH_MAX_LAT
}

/**
 * Convert latitude/longitude to UPS. Zones A and Y lie west of the
 * 0°/180° meridian, B and Z east of it.
 */
export function latLngToUps(lat: number, lng: number): UpsCoordinate {
  if (!isUpsLatitude(lat) || lat > 90 || lat < -90) {
    throw new RangeError(`Latitude ${lat} is outside the UPS polar caps`)
  }

  const north = lat > 0
  const phi = toRadians(Math.abs(lat))
  const lambda = toRadians(lng)
  const eSinPhi = E * Math.sin(phi)
  const t =
    Math.tan(Math.PI / 4 - phi / 2) / ((1 - eSinPhi) / (1 + eSinPhi)) ** (E / 2)
  const rho = (2 * A * K0 * t) / C

  // Round to the micrometre, as geodesy does for MGRS, so the zone and a
  // polar MGRS square agree on which side of the meridian a point is, and a
  // square's corner read back does not fall a metre short.
  const easting = roundToMicrometre(FALSE_ORIGIN + rho * Math.sin(lambda))
  const northing = roundToMicrometre(
    north
      ? FALSE_ORIGIN - rho * Math.cos(lambda)
      : FALSE_ORIGIN + rho * Math.cos(lambda)
  )
  const east = easting >= FALSE_ORIGIN
  const zone: UpsZone = north ? (east ? 'Z' : 'Y') : east ? 'B' : 'A'

  return { zone, easting, northing }
}

/** Convert UPS to latitude/longitude. */
export function upsToLatLng({ zone, easting, northing }: UpsCoordinate): {
  lat: number
  lng: number
} {
  const north = isNorthZone(zone)
  const dx = easting - FALSE_ORIGIN
  const dy = northing - FALSE_ORIGIN
  const rho = Math.hypot(dx, dy)

  if (rho === 0) {
    return { lat: north ? 90 : -90, lng: 0 }
  }

  const t = (rho * C) / (2 * A * K0)
  let phi = Math.PI / 2 - 2 * Math.atan(t)
  for (let i = 0; i < 20; i++) {
    const eSinPhi = E * Math.sin(phi)
    const next =
      Math.PI / 2 -
      2 * Math.atan(t * ((1 - eSinPhi) / (1 + eSinPhi)) ** (E / 2))
    const done = Math.abs(next - phi) < 1e-14
    phi = next
    if (done) break
  }

  const lambda = north ? Math.atan2(dx, -dy) : Math.atan2(dx, dy)

  return {
    lat: north ? toDegrees(phi) : -toDegrees(phi),
    lng: toDegrees(lambda)
  }
}

/**
 * True when a UPS easting/northing lies on the polar grid of its zone,
 * allowing the one-tile margin UPS has past the MGRS squares.
 */
export function isOnUpsGrid({ zone, easting, northing }: UpsCoordinate) {
  const north = isNorthZone(zone)
  const min = (minTile(north) - 1) * TILE
  const max = (maxTile(north) + 1) * TILE

  return easting >= min && easting <= max && northing >= min && northing <= max
}

// Column letters for zones A, B, Y, Z, and row letters south then north.
const POLAR_COLUMNS: Record<UpsZone, string> = {
  A: 'JKLPQRSTUXYZ',
  B: 'ABCFGHJKLPQR',
  Y: 'RSTUXYZ',
  Z: 'ABCFGHJ'
}
const POLAR_ROWS = {
  south: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  north: 'ABCDEFGHJKLMNP'
}

const columnOffset = (zone: UpsZone) =>
  zone === 'B' || zone === 'Z'
    ? FALSE_ORIGIN / TILE
    : minTile(isNorthZone(zone))
const rowLetters = (zone: UpsZone) =>
  isNorthZone(zone) ? POLAR_ROWS.north : POLAR_ROWS.south

const POLAR_MGRS_PATTERN = /^([ABYZ])([A-Z])([A-Z])(\d+)$/i

/**
 * Convert latitude/longitude in a UPS polar cap to polar MGRS, spaced as
 * geodesy writes MGRS: "Z AH 00000 00000". Digits are truncated, as MGRS
 * requires.
 */
export function latLngToPolarMgrs(
  lat: number,
  lng: number,
  digits: 2 | 4 | 6 | 8 | 10
): string {
  const { zone, easting, northing } = latLngToUps(lat, lng)
  const column =
    POLAR_COLUMNS[zone][Math.floor(easting / TILE) - columnOffset(zone)]
  const row =
    rowLetters(zone)[Math.floor(northing / TILE) - minTile(isNorthZone(zone))]

  if (!column || !row) {
    throw new RangeError(`Latitude ${lat} is outside the polar MGRS grid`)
  }

  const half = digits / 2
  const scale = 10 ** (5 - half)
  const e = Math.floor((easting % TILE) / scale)
  const n = Math.floor((northing % TILE) / scale)

  return `${zone} ${column}${row} ${String(e).padStart(half, '0')} ${String(n).padStart(half, '0')}`
}

/** True for a whitespace-free polar MGRS reference with valid letters. */
export function isPolarMgrs(compact: string): boolean {
  return polarMgrsToUps(compact) !== undefined
}

/**
 * Read a whitespace-free polar MGRS reference ("ZAH0000000000") as the UPS
 * coordinate of the south-west corner of its square, as geodesy does for
 * MGRS. Undefined when the letters or digits are not polar MGRS.
 */
export function polarMgrsToUps(compact: string): UpsCoordinate | undefined {
  const match = compact.toUpperCase().match(POLAR_MGRS_PATTERN)
  if (!match) return undefined

  const [, zoneLetter, columnLetter, rowLetter, digits] = match
  if (digits.length % 2 !== 0 || digits.length > 10) return undefined

  const zone = zoneLetter as UpsZone
  const column = POLAR_COLUMNS[zone].indexOf(columnLetter)
  const row = rowLetters(zone).indexOf(rowLetter)
  if (column === -1 || row === -1) return undefined

  const half = digits.length / 2
  const scale = 10 ** (5 - half)

  return {
    zone,
    easting:
      (column + columnOffset(zone)) * TILE +
      Number(digits.slice(0, half)) * scale,
    northing:
      (row + minTile(isNorthZone(zone))) * TILE +
      Number(digits.slice(half)) * scale
  }
}
