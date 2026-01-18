/**
 * Parse MGRS (Military Grid Reference System) format
 * Supports: 33TWN0000410000 (compact) | 33T WN 00004 10000 (spaced)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, removeWhitespace, isValidCoordinate } from '../normalize'
import Mgrs from 'geodesy/mgrs.js'

export function parseMGRS(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const compact = removeWhitespace(normalized)
  
  // MGRS format: zone letter grid-square easting northing
  // Example: 33TWN0000410000 or 17TNE8913847781
  
  try {
    // geodesy library accepts compact MGRS strings
    const mgrs = Mgrs.parse(compact)
    
    // Convert to lat/lng
    const latLng = mgrs.toUtm().toLatLon()
    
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
        message: `Failed to parse MGRS coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
