/**
 * Parse Degrees Decimal Minutes (DDM) format
 * Supports: 40° 26.767' N, 79° 58.933' W | 40 26.767 N 79 58.933 W | N40 26.767 W79 58.933
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'

export function parseDDM(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  // Pattern for DDM: degrees, decimal minutes with optional direction
  // 40° 26.767' N, 79° 58.933' W or 40 26.767 N 79 58.933 W
  const pattern = /([NS])?[\s°]*(\d+)[\s°]+(\d+\.?\d*)['′]?\s*([NS])?\s*[,\s]+\s*([EW])?[\s°]*(\d+)[\s°]+(\d+\.?\d*)['′]?\s*([EW])?/i
  
  const match = normalized.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Degrees Decimal Minutes format'
      }
    }
  }
  
  const [, latDir1, latDeg, latMin, latDir2, lngDir1, lngDeg, lngMin, lngDir2] = match
  
  // Convert DDM to DD
  let lat = parseFloat(latDeg) + parseFloat(latMin) / 60
  let lng = parseFloat(lngDeg) + parseFloat(lngMin) / 60
  
  // Apply direction letters
  const latDirection = latDir1 || latDir2
  const lngDirection = lngDir1 || lngDir2
  
  if (latDirection && latDirection.toUpperCase() === 'S') {
    lat = -lat
  }
  
  if (lngDirection && lngDirection.toUpperCase() === 'W') {
    lng = -lng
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
