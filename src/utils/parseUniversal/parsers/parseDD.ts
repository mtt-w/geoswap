/**
 * Parse Decimal Degrees (DD) format
 * Supports: 40.446, -79.982 | 40.446° N, 79.982° W | N40.446 W79.982
 */

import {
  getDegreePattern,
  isValidCoordinate,
  normalizeInput
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseDD(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const degreePattern = getDegreePattern()

  // Pattern: captures lat/lng with optional direction letters and altitude
  // Supports: 40.446, -79.982 | 40.446° N, 79.982° W | N40.446 W79.982 | 40.446N 79.982W
  // After normalization, all separators are spaces
  const pattern = new RegExp(
    `([NS])?\\s*${degreePattern}*([+-]?\\d+\\.?\\d*)\\s*${degreePattern}*\\s*([NS])?\\s+([EW])?\\s*${degreePattern}*([+-]?\\d+\\.?\\d*)\\s*${degreePattern}*\\s*([EW])?(?:\\s+([+-]?\\d+\\.?\\d*)\\s*m?)?`,
    'i'
  )

  const match = normalized.match(pattern)

  if (!match) {
    // Try simpler two-number pattern (now space-separated after normalization)
    // Matches: lat lng [altitude]
    const simplePattern =
      /^([+-]?\d+\.?\d*)\s+([+-]?\d+\.?\d*)(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/
    const simpleMatch = normalized.match(simplePattern)

    if (simpleMatch) {
      const val1 = parseFloat(simpleMatch[1])
      const val2 = parseFloat(simpleMatch[2])
      const altitude = simpleMatch[3] ? parseFloat(simpleMatch[3]) : undefined

      // Determine which interpretation is valid
      const latLngValid = isValidCoordinate(val1, val2)
      const lngLatValid = isValidCoordinate(val2, val1)

      // If both valid, it's ambiguous - return as-is and let parseUniversal handle it
      if (latLngValid && lngLatValid) {
        return { lat: val1, lng: val2, altitude }
      }

      // If only lng,lat is valid, swap them
      if (lngLatValid && !latLngValid) {
        return { lat: val2, lng: val1, altitude }
      }

      // If only lat,lng is valid, use as-is
      if (latLngValid) {
        return { lat: val1, lng: val2, altitude }
      }

      // Neither is valid
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${val1}, ${val2}`
        }
      }
    }

    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Decimal Degrees format'
      }
    }
  }

  const [, latDir1, latVal, latDir2, lngDir1, lngVal, lngDir2, altVal] = match

  let lat = parseFloat(latVal)
  let lng = parseFloat(lngVal)
  const altitude = altVal ? parseFloat(altVal) : undefined

  // Apply direction letters
  const latDirection = latDir1 || latDir2
  const lngDirection = lngDir1 || lngDir2

  if (latDirection && latDirection.toUpperCase() === 'S') {
    lat = -Math.abs(lat)
  } else if (latDirection && latDirection.toUpperCase() === 'N') {
    lat = Math.abs(lat)
  }

  if (lngDirection && lngDirection.toUpperCase() === 'W') {
    lng = -Math.abs(lng)
  } else if (lngDirection && lngDirection.toUpperCase() === 'E') {
    lng = Math.abs(lng)
  }

  // If no direction letters, check if we need to swap
  if (!latDirection && !lngDirection) {
    const latLngValid = isValidCoordinate(lat, lng)
    const lngLatValid = isValidCoordinate(lng, lat)

    // If both interpretations are invalid, return error
    if (!latLngValid && !lngLatValid) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
        }
      }
    }

    // If both valid, it's ambiguous - return as-is
    if (latLngValid && lngLatValid) {
      return { lat, lng, altitude }
    }

    // If only lng,lat is valid, swap them
    if (lngLatValid && !latLngValid) {
      return { lat: lng, lng: lat, altitude }
    }

    // If only lat,lng is valid, return as-is
    if (latLngValid) {
      return { lat, lng, altitude }
    }
  }

  // Validate ranges (only when direction letters are present)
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
