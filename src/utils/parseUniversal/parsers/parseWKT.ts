/**
 * Parse WKT (Well-Known Text) Point format
 * Supports: POINT(-79.982 40.446) | POINT Z (-79.982 40.446 250)
 */

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseWKT(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input).toUpperCase()

  // Pattern for POINT or POINT Z with coordinates
  const pattern =
    /^POINT\s*Z?\s*\(\s*(-?\d+\.?\d*)\s+(-?\d+\.?\d*)(?:\s+(-?\d+\.?\d*))?\s*\)$/i

  const match = normalized.match(pattern)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Invalid WKT Point format. Expected: POINT(lng lat) or POINT Z(lng lat alt)'
      }
    }
  }

  // WKT is always longitude, latitude, altitude
  const lng = parseFloat(match[1])
  const lat = parseFloat(match[2])
  const altitude = match[3] ? parseFloat(match[3]) : undefined

  if (!isValidCoordinate(lat, lng)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
      }
    }
  }

  return { lat, lng, altitude }
}
