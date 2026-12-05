/**
 * Parse UTM (Universal Transverse Mercator) format
 * Supports: 17 N 589138.14 4477813.19 | 17N 589138 4477813 | 31U 452483 5411728
 * and, in the polar regions UTM leaves out, UPS: Z 2426773mE 1530125mN
 */

import Utm from 'geodesy/utm.js'

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'
import { hasUPSAltitude, isUPS, parseUPS } from './parseUPS'

const UTM_BANDS = 'CDEFGHJKLMNPQRSTUVWX'
const UTM_PATTERN = /^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d+\.?\d*)\s+(\d+\.?\d*)$/i
// UTM shape followed by a trailing altitude value, e.g. "17 N 589138 4477813 250m"
const UTM_WITH_ALTITUDE_PATTERN =
  /^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d+\.?\d*)\s+(\d+\.?\d*)\s+[+-]?\d+\.?\d*\s*m?$/i

/**
 * True when the input is a UTM reference with a trailing altitude value.
 * Requires a 5+ digit easting so lat/lon inputs are never claimed as UTM.
 */
export function hasUTMAltitude(input: string): boolean {
  const match = normalizeInput(input).match(UTM_WITH_ALTITUDE_PATTERN)

  return match !== null && match[3].split('.')[0].length >= 5
}

function latitudeBandToHemisphere(band: string): 'N' | 'S' {
  return band.toUpperCase() < 'N' ? 'S' : 'N'
}

function latitudeBandBounds(band: string): [number, number] {
  const index = UTM_BANDS.indexOf(band.toUpperCase())
  const min = -80 + index * 8
  const max = band.toUpperCase() === 'X' ? 84 : min + 8

  return [min, max]
}

function isLatitudeInBand(lat: number, band: string): boolean {
  const [min, max] = latitudeBandBounds(band)

  return lat >= min && (band.toUpperCase() === 'X' ? lat <= max : lat < max)
}

export function parseUTM(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  // UPS is the polar half of the UTM output, so UTM reads it too.
  if (isUPS(normalized) || hasUPSAltitude(normalized)) {
    return parseUPS(normalized)
  }

  if (hasUTMAltitude(normalized)) {
    return {
      error: {
        code: 'ALTITUDE_NOT_ALLOWED',
        message:
          'UTM is a 2D grid format and does not accept altitude. Remove the trailing altitude value.'
      }
    }
  }

  // Pattern: zone, hemisphere or latitude band, easting, northing
  const match = normalized.match(UTM_PATTERN)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Could not parse as UTM format. Expected: zone hemisphere/band easting northing'
      }
    }
  }

  const [, zone, designator, easting, northing] = match

  const zoneNum = parseInt(zone)
  const upperDesignator = designator.toUpperCase()
  const isNorthSouth = upperDesignator === 'N' || upperDesignator === 'S'
  const usesLatitudeBand = !isNorthSouth
  const hem = usesLatitudeBand
    ? latitudeBandToHemisphere(upperDesignator)
    : (upperDesignator as 'N' | 'S')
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

    if (usesLatitudeBand && !isLatitudeInBand(lat, upperDesignator)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `UTM latitude band ${upperDesignator} does not match converted latitude: ${lat}`
        }
      }
    }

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
