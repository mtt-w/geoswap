/**
 * Parse Degrees Decimal Minutes (DDM) format
 * Supports: 40° 26.767' N, 79° 58.933' W | 40 26.767 N 79 58.933 W | N40 26.767 W79 58.933
 */

import {
  getDegreePattern,
  getMinutePattern,
  isValidCoordinate,
  normalizeInput
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseDDM(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const degreePattern = getDegreePattern()
  const minutePattern = getMinutePattern()

  // Pattern for DDM: degrees, decimal minutes with optional direction
  // More flexible pattern that accepts either lat,lng or lng,lat order
  // Matches: degrees minutes with direction letters (N/S/E/W)
  const pattern = new RegExp(
    `([NSEW])?\\s*${degreePattern}?\\s*(\\d+)\\s*${degreePattern}*\\s+(\\d+\\.?\\d*)\\s*${minutePattern}?\\s*([NSEW])?\\s*[,\\s]+\\s*([NSEW])?\\s*${degreePattern}?\\s*(\\d+)\\s*${degreePattern}*\\s+(\\d+\\.?\\d*)\\s*${minutePattern}?\\s*([NSEW])?`,
    'i'
  )

  const match = normalized.match(pattern)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Degrees Decimal Minutes format'
      }
    }
  }

  const [, dir1a, deg1, min1, dir1b, dir2a, deg2, min2, dir2b] = match

  // Convert DDM to DD for both coordinates
  const coord1 = parseFloat(deg1) + parseFloat(min1) / 60
  const coord2 = parseFloat(deg2) + parseFloat(min2) / 60

  // Determine which is lat and which is lng based on direction letters
  const direction1 = (dir1a || dir1b)?.toUpperCase()
  const direction2 = (dir2a || dir2b)?.toUpperCase()

  let lat: number
  let lng: number

  // Figure out which coordinate is which based on direction letters
  if (direction1 === 'N' || direction1 === 'S') {
    // First coordinate is latitude
    lat = direction1 === 'S' ? -coord1 : coord1
    lng = direction2 === 'W' ? -coord2 : coord2
  } else if (direction1 === 'E' || direction1 === 'W') {
    // First coordinate is longitude, second is latitude
    lng = direction1 === 'W' ? -coord1 : coord1
    lat = direction2 === 'S' ? -coord2 : coord2
  } else {
    // No direction letters found, can't determine order
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Could not determine coordinate order without direction letters'
      }
    }
  }

  // Validate ranges
  if (!isValidCoordinate(lat, lng)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
      }
    }
  }

  return { lat, lng }
}
