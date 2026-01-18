/**
 * Parse GeoJSON Point format
 * Supports: {"type":"Point","coordinates":[-79.982,40.446]} | with altitude
 */

import { getCoord } from '@turf/invariant'
import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, isValidCoordinate } from '../normalize'

export function parseGeoJSON(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  
  try {
    const json = JSON.parse(normalized)
    
    // Use turfjs to validate the geometry - will throw if not a valid Point
    let coords: number[]
    try {
      coords = getCoord(json)
    } catch (err) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Only GeoJSON Point type is supported'
        }
      }
    }
    
    // GeoJSON is always [longitude, latitude, altitude?]
    const lng = coords[0]
    const lat = coords[1]
    const altitude = json.coordinates?.[2]
    
    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
        }
      }
    }
    
    return { lat, lng, altitude: altitude !== undefined ? altitude : undefined }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to parse GeoJSON: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
