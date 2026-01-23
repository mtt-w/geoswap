/**
 * Parse GeoJSON Point format
 * Supports: {"type":"Point","coordinates":[-79.982,40.446]} | with altitude
 */

import { getCoord } from '@turf/invariant'

import { isValidCoordinate, normalizeInput } from '../normalize'
import type {
  DecimalCoordinate,
  GeoJSONPointGeometry,
  ParseError
} from '../types'

export function parseGeoJSON(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  try {
    const json = JSON.parse(normalized)

    const geometry = resolvePointGeometry(json)
    if (!geometry) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Only GeoJSON Point type is supported'
        }
      }
    }

    // Use turfjs to validate the geometry - will throw if not a valid Point
    let coords: number[]
    try {
      coords = getCoord(geometry)
    } catch (err) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Only GeoJSON Point type is supported'
        }
      }
    }

    // GeoJSON is always [longitude, latitude, altitude?]
    if (coords.length < 2 || coords.length > 3) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message:
            'GeoJSON Point coordinates must be [lng, lat] or [lng, lat, altitude]'
        }
      }
    }

    const lng = coords[0]
    const lat = coords[1]
    const altitude = coords[2]

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'GeoJSON Point coordinates must be finite numbers'
        }
      }
    }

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

function resolvePointGeometry(value: unknown): GeoJSONPointGeometry | null {
  if (!value || typeof value !== 'object') return null

  if ('type' in value && (value as { type?: string }).type === 'Point') {
    return value as GeoJSONPointGeometry
  }

  if ('type' in value && (value as { type?: string }).type === 'Feature') {
    const feature = value as { geometry?: { type?: string } }
    if (!feature.geometry || feature.geometry.type !== 'Point') {
      return null
    }
    return feature.geometry as GeoJSONPointGeometry
  }

  return null
}
