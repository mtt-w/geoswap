/**
 * Parse ECEF (Earth-Centered, Earth-Fixed) coordinates
 * Supports: 1113194.91 -4841695.21 4078625.30 | 1113194.91, -4841695.21, 4078625.30
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'
import LatLon, { Cartesian } from 'geodesy/latlon-ellipsoidal-datum.js'

export function parseECEF(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  // Pattern: three space or comma separated numbers
  const pattern = /^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/
  
  const match = normalized.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as ECEF format. Expected: X Y Z'
      }
    }
  }
  
  const [, x, y, z] = match
  
  const xVal = parseFloat(x)
  const yVal = parseFloat(y)
  const zVal = parseFloat(z)
  
  try {
    // Create Cartesian coordinate from ECEF
    const cartesian = new Cartesian(xVal, yVal, zVal)
    
    // Convert to lat/lng
    const latLng = cartesian.toLatLon()
    
    const lat = latLng.lat
    const lng = latLng.lon
    
    // Validate the result
    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Converted coordinates out of range: ${lat}, ${lng}`
        }
      }
    }
    
    return { lat, lng }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert ECEF coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
