/**
 * Parse UPS (Universal Polar Stereographic) format
 * Supports: Z 2426773mE 1530125mN | Z 2426773 1530125 | A 1292051.12 2707948.88
 */

import { normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'
import { isOnUpsGrid, upsToLatLng, type UpsZone } from '../ups'

// Zone, then easting and northing in metres with optional mE/mN units. UPS
// values are 6 or 7 digits, which keeps other inputs from looking like UPS.
const UPS_BODY =
  '([ABYZ])\\s*(\\d{6,7}(?:\\.\\d+)?)\\s*(?:m?E)?\\s+(\\d{6,7}(?:\\.\\d+)?)\\s*(?:m?N)?'
const UPS_PATTERN = new RegExp(`^${UPS_BODY}$`, 'i')
// UPS followed by a trailing altitude value, e.g. "Z 2426773 1530125 250m"
const UPS_WITH_ALTITUDE_PATTERN = new RegExp(
  `^${UPS_BODY}\\s+[+-]?\\d+(?:\\.\\d+)?\\s*m?$`,
  'i'
)

/** True when the input has the shape of a UPS reference. */
export function isUPS(input: string): boolean {
  return UPS_PATTERN.test(normalizeInput(input))
}

/** True when the input is a UPS reference with a trailing altitude value. */
export function hasUPSAltitude(input: string): boolean {
  return UPS_WITH_ALTITUDE_PATTERN.test(normalizeInput(input))
}

export function parseUPS(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  if (hasUPSAltitude(normalized)) {
    return {
      error: {
        code: 'ALTITUDE_NOT_ALLOWED',
        message:
          'UPS is a 2D grid format and does not accept altitude. Remove the trailing altitude value.'
      }
    }
  }

  const match = normalized.match(UPS_PATTERN)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Could not parse as UPS format. Expected: zone (A, B, Y or Z) easting northing'
      }
    }
  }

  const [, zone, easting, northing] = match
  const ups = {
    zone: zone.toUpperCase() as UpsZone,
    easting: parseFloat(easting),
    northing: parseFloat(northing)
  }

  if (!isOnUpsGrid(ups)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `UPS easting and northing are outside the polar grid of zone ${ups.zone}`
      }
    }
  }

  return upsToLatLng(ups)
}
