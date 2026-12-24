/**
 * Convert decimal degrees to GEOREF format.
 */

import type { PrecisionOptions } from '../types'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

// Find the containing cell before shifting the origin. Compare against the
// nearest boundary in degrees because multiplying can round across it
// (e.g. 0.0045 * 6000 is just below 27).
function cellIndex(degrees: number, unitsPerDegree: number): number {
  const nearest = Math.round(degrees * unitsPerDegree)
  return degrees < nearest / unitsPerDegree ? nearest - 1 : nearest
}

export function toGEOREF(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const digits = options?.georef ?? 8
  if (digits !== 4 && digits !== 6 && digits !== 8) {
    throw new RangeError('GEOREF requires 4, 6 or 8 digits')
  }

  const width = digits / 2
  const unitsPerDegree = 60 * 10 ** (width - 2)

  // The antimeridian wraps to 180°W. The North Pole belongs to the last row.
  const x =
    cellIndex(lng === 180 ? -180 : lng, unitsPerDegree) + 180 * unitsPerDegree
  const y = Math.min(
    cellIndex(lat, unitsPerDegree) + 90 * unitsPerDegree,
    180 * unitsPerDegree - 1
  )
  const lngDegree = Math.floor(x / unitsPerDegree)
  const latDegree = Math.floor(y / unitsPerDegree)
  const minutes = (units: number) =>
    (units % unitsPerDegree).toString().padStart(width, '0')

  return (
    alphabet[Math.floor(lngDegree / 15)] +
    alphabet[Math.floor(latDegree / 15)] +
    alphabet[lngDegree % 15] +
    alphabet[latDegree % 15] +
    minutes(x) +
    minutes(y)
  )
}
