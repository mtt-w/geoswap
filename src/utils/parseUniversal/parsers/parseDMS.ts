/**
 * Parse Degrees Minutes Seconds (DMS) format
 * Supports: 40° 26' 46" N, 79° 58' 56" W | 40 26 46 N 79 58 56 W | 271800.00N 0870000.00W (packed)
 */

import {
  getDegreePattern,
  getMinutePattern,
  getSecondPattern,
  isValidCoordinate,
  normalizeInput
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseDMS(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const degreePattern = getDegreePattern()
  const minutePattern = getMinutePattern()
  const secondPattern = getSecondPattern()

  // Try packed DMS format first: 271800.00N 0870000.00W (DDMMSS.ssN DDDMMSS.ssW)
  // Support both lat,lng and lng,lat order
  const packedPattern = /(\d{6,8}\.?\d*)([NSEW])\s+(\d{6,8}\.?\d*)([NSEW])/i
  const packedMatch = normalized.match(packedPattern)

  if (packedMatch) {
    const [, packed1, dir1, packed2, dir2] = packedMatch

    let lat: number, lng: number

    // Determine which is lat and which is lng based on direction letters
    if (dir1.toUpperCase() === 'N' || dir1.toUpperCase() === 'S') {
      // First coordinate is latitude (2 digits for degrees)
      const latDeg = parseInt(packed1.substring(0, 2))
      const latMin = parseInt(packed1.substring(2, 4))
      const latSec = parseFloat(packed1.substring(4))
      lat = latDeg + latMin / 60 + latSec / 3600
      if (dir1.toUpperCase() === 'S') lat = -lat

      // Second coordinate is longitude (3 digits for degrees)
      const lngDeg = parseInt(packed2.substring(0, 3))
      const lngMin = parseInt(packed2.substring(3, 5))
      const lngSec = parseFloat(packed2.substring(5))
      lng = lngDeg + lngMin / 60 + lngSec / 3600
      if (dir2.toUpperCase() === 'W') lng = -lng
    } else {
      // First coordinate is longitude (3 digits for degrees)
      const lngDeg = parseInt(packed1.substring(0, 3))
      const lngMin = parseInt(packed1.substring(3, 5))
      const lngSec = parseFloat(packed1.substring(5))
      lng = lngDeg + lngMin / 60 + lngSec / 3600
      if (dir1.toUpperCase() === 'W') lng = -lng

      // Second coordinate is latitude (2 digits for degrees)
      const latDeg = parseInt(packed2.substring(0, 2))
      const latMin = parseInt(packed2.substring(2, 4))
      const latSec = parseFloat(packed2.substring(4))
      lat = latDeg + latMin / 60 + latSec / 3600
      if (dir2.toUpperCase() === 'S') lat = -lat
    }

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

  // Standard DMS format: 40° 26' 46" N, 79° 58' 56" W or 40 26 46 N 79 58 56 W
  // More flexible pattern that accepts either lat,lng or lng,lat order
  const pattern = new RegExp(
    `([NSEW])?\\s*${degreePattern}?\\s*(\\d+)\\s*${degreePattern}*\\s+(\\d+)\\s*${minutePattern}?\\s+(\\d+\\.?\\d*)\\s*${secondPattern}?\\s*([NSEW])?\\s*[,\\s]+\\s*([NSEW])?\\s*${degreePattern}?\\s*(\\d+)\\s*${degreePattern}*\\s+(\\d+)\\s*${minutePattern}?\\s+(\\d+\\.?\\d*)\\s*${secondPattern}?\\s*([NSEW])?`,
    'i'
  )

  const match = normalized.match(pattern)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Degrees Minutes Seconds format'
      }
    }
  }

  const [, dir1a, deg1, min1, sec1, dir1b, dir2a, deg2, min2, sec2, dir2b] =
    match

  // Convert DMS to DD for both coordinates
  const coord1 =
    parseFloat(deg1) + parseFloat(min1) / 60 + parseFloat(sec1) / 3600
  const coord2 =
    parseFloat(deg2) + parseFloat(min2) / 60 + parseFloat(sec2) / 3600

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
