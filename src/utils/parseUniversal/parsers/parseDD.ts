/**
 * Parse Decimal Degrees (DD) format
 * Supports: 40.446, -79.982 | 40.446° N, 79.982° W | N40.446 W79.982
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'

export function parseDD(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  // Pattern: captures lat/lng with optional direction letters and altitude
  // Supports: 40.446, -79.982 | 40.446° N, 79.982° W | N40.446 W79.982 | 40.446N 79.982W
  const pattern = /([NS])?[\s°]*([+-]?\d+\.?\d*)[\s°]*([NS])?\s*[,\s]\s*([EW])?[\s°]*([+-]?\d+\.?\d*)[\s°]*([EW])?(?:[,\s]\s*([+-]?\d+\.?\d*)\s*m?)?/i
  
  const match = normalized.match(pattern)
  
  if (!match) {
    // Try simpler two-number pattern
    const simplePattern = /^([+-]?\d+\.?\d*)[,\s]+([+-]?\d+\.?\d*)(?:[,\s]+([+-]?\d+\.?\d*))?$/
    const simpleMatch = normalized.match(simplePattern)
    
    if (simpleMatch) {
      const val1 = parseFloat(simpleMatch[1])
      const val2 = parseFloat(simpleMatch[2])
      const altitude = simpleMatch[3] ? parseFloat(simpleMatch[3]) : undefined
      
      // Try both interpretations - will be handled by parseUniversal for ambiguity
      return { lat: val1, lng: val2, altitude }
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
  
  // Validate ranges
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
