/**
 * Parse Degrees Minutes Seconds (DMS) format
 * Supports: 40° 26' 46" N, 79° 58' 56" W | 40 26 46 N 79 58 56 W | 271800.00N 0870000.00W (packed)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'

export function parseDMS(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  // Try packed DMS format first: 271800.00N 0870000.00W (DDMMSS.ssN DDDMMSS.ssW)
  const packedPattern = /(\d{6,7}\.?\d*)([NS])\s+(\d{7,8}\.?\d*)([EW])/i
  const packedMatch = normalized.match(packedPattern)
  
  if (packedMatch) {
    const [, latPacked, latDir, lngPacked, lngDir] = packedMatch
    
    // Parse packed format: first 2-3 digits = degrees, next 2 = minutes, rest = seconds
    const latStr = latPacked
    const lngStr = lngPacked
    
    // Latitude: 2 digits for degrees
    const latDeg = parseInt(latStr.substring(0, 2))
    const latMin = parseInt(latStr.substring(2, 4))
    const latSec = parseFloat(latStr.substring(4))
    
    // Longitude: 3 digits for degrees
    const lngDeg = parseInt(lngStr.substring(0, 3))
    const lngMin = parseInt(lngStr.substring(3, 5))
    const lngSec = parseFloat(lngStr.substring(5))
    
    let lat = latDeg + latMin / 60 + latSec / 3600
    let lng = lngDeg + lngMin / 60 + lngSec / 3600
    
    if (latDir.toUpperCase() === 'S') lat = -lat
    if (lngDir.toUpperCase() === 'W') lng = -lng
    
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
  // Make symbols optional to handle both formats
  const pattern = /([NS])?[\s°]*(\d+)[\s°]+(\d+)['′\s]+(\d+\.?\d*)["″\s]*([NS])?\s*[,\s]+\s*([EW])?[\s°]*(\d+)[\s°]+(\d+)['′\s]+(\d+\.?\d*)["″\s]*([EW])?/i
  
  const match = normalized.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Degrees Minutes Seconds format'
      }
    }
  }
  
  const [, latDir1, latDeg, latMin, latSec, latDir2, lngDir1, lngDeg, lngMin, lngSec, lngDir2] = match
  
  // Convert DMS to DD
  let lat = parseFloat(latDeg) + parseFloat(latMin) / 60 + parseFloat(latSec) / 3600
  let lng = parseFloat(lngDeg) + parseFloat(lngMin) / 60 + parseFloat(lngSec) / 3600
  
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
