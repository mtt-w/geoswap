/**
 * Convert decimal degrees to USNG format (spaced MGRS)
 */

import type { PrecisionOptions } from '../types'
import { toMGRS } from './toMGRS'

export function toUSNG(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const mgrs = toMGRS(lat, lng, options)

  // USNG is MGRS with spaces: zone+band, grid square, easting, northing
  // Example: 17TNE8913847781 -> 17T NE 89138 47781

  // Extract parts using regex
  const pattern = /^(\d{1,2}[C-X])([A-Z]{2})(\d+)$/
  const match = mgrs.match(pattern)

  if (!match) {
    return mgrs // Return as-is if can't parse
  }

  const [, zoneBand, gridSquare, coordinates] = match

  // Split coordinates in half for easting and northing
  const halfLen = Math.floor(coordinates.length / 2)
  const easting = coordinates.substring(0, halfLen)
  const northing = coordinates.substring(halfLen)

  return `${zoneBand} ${gridSquare} ${easting} ${northing}`
}
