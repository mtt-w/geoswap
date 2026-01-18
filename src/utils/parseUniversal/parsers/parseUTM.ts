/**
 * Parse UTM (Universal Transverse Mercator) format
 * Supports: 17 N 589138.14 4477813.19 | 17 N 589138 4477813
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'
import Utm from 'geodesy/utm.js'

export function parseUTM(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  // Pattern: zone hemisphere easting northing
  const pattern = /^(\d{1,2})\s*([NS])\s+(\d+\.?\d*)\s+(\d+\.?\d*)$/i
  
  const match = normalized.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as UTM format. Expected: zone hemisphere easting northing'
      }
    }
  }
  
  const [, zone, hemisphere, easting, northing] = match
  
  const zoneNum = parseInt(zone)
  const hem = hemisphere.toUpperCase() as 'N' | 'S'
  const east = parseFloat(easting)
  const north = parseFloat(northing)
  
  // Validate zone
  if (zoneNum < 1 || zoneNum > 60) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `UTM zone must be between 1 and 60. Got: ${zoneNum}`
      }
    }
  }
  
  try {
    // Parse UTM string and convert using geodesy
    // Format must be: "zone hemisphere easting northing" (4 whitespace-separated elements)
    const utm = Utm.parse(`${zoneNum} ${hem} ${east} ${north}`)
    
    // Convert to lat/lng
    const latLng = utm.toLatLon()
    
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
        message: `Failed to convert UTM coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
