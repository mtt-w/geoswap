/**
 * Parse GARS (Global Area Reference System) format
 * Supports: 213LX17 (full precision) | 213LX (base cell)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, removeWhitespace, isValidCoordinate } from '../normalize'
import { GARS } from '@ngageoint/gars-js'

export function parseGARS(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const gars = removeWhitespace(normalized).toUpperCase()
  
  // GARS format: zone(001-720) + latitude band(AA-QZ) + optional quadrant(1-4) + optional keypad(1-9)
  const pattern = /^(\d{3})([A-Z]{2})(\d{1,2})?$/
  const match = gars.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Invalid GARS format. Expected: 001-720 + AA-QZ + optional 1-4 + optional 1-9'
      }
    }
  }
  
  const [, zone] = match
  const zoneNum = parseInt(zone)
  
  if (zoneNum < 1 || zoneNum > 720) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `GARS zone must be between 001 and 720. Got: ${zone}`
      }
    }
  }
  
  try {
    // Parse GARS using the library
    const garsCoord = GARS.parse(gars)
    
    // Convert to lat/lng (returns center of the cell)
    const point = garsCoord.toPoint()
    const lat = point.getLatitude()
    const lng = point.getLongitude()
    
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
        message: `Failed to parse GARS coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
