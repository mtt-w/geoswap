/**
 * Parse MGRS (Military Grid Reference System) format
 * Supports: 33TWN0000410000 (compact) | 33T WN 00004 10000 (spaced)
 * and polar MGRS in zones A, B, Y and Z: ZAH0000000000 | Z AH 00000 00000
 */

import Mgrs from 'geodesy/mgrs.js'

import {
  isValidCoordinate,
  normalizeInput,
  removeWhitespace
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'
import { polarMgrsToUps, upsToLatLng } from '../ups'

// Grid reference digits (one run, or easting/northing runs) plus a trailing number
const MGRS_WITH_TRAILING_NUMBER_PATTERN =
  /^(\d{1,2}\s*[C-HJ-NP-X]|[ABYZ])\s*([A-HJ-NP-Z]{2})\s*(\d+)(?:\s+(\d+))?\s+([+-]?\d+(?:\.\d+)?)\s*(m)?$/i

/**
 * True when the input is an MGRS/USNG reference with a trailing altitude value.
 * Must run before whitespace is stripped, otherwise the altitude digits are
 * silently merged into the grid digits.
 */
export function hasMGRSAltitude(input: string): boolean {
  const match = normalizeInput(input).match(MGRS_WITH_TRAILING_NUMBER_PATTERN)

  if (!match) {
    return false
  }

  const [, , , first, second, trailing, unit] = match

  if (second !== undefined) {
    // "17T NE 89138 47781 250": equal easting/northing runs, then altitude
    return first.length === second.length
  }

  // "17T NE 8913 4778" is a spaced easting/northing pair, not altitude
  if (!unit && first.length === trailing.length) {
    return false
  }

  // "17TNE8913847781 250": one even-length digit run, then altitude
  return first.length % 2 === 0
}

export function parseMGRS(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  if (hasMGRSAltitude(normalized)) {
    return {
      error: {
        code: 'ALTITUDE_NOT_ALLOWED',
        message:
          'MGRS and USNG are 2D grid formats and do not accept altitude. Remove the trailing altitude value.'
      }
    }
  }

  const compact = removeWhitespace(normalized)

  // MGRS format: zone letter grid-square easting northing
  // Example: 33TWN0000410000 or 17TNE8913847781

  // geodesy has no polar MGRS; zones A, B, Y and Z are read as UPS.
  const polar = polarMgrsToUps(compact)
  if (polar) {
    return upsToLatLng(polar)
  }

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
