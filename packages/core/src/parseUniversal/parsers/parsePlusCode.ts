/**
 * Parse Open Location Code (Plus Code) format.
 */

import {
  decodeOpenLocationCode,
  isFullOpenLocationCode,
  isShortOpenLocationCode,
  isValidOpenLocationCode
} from '../openLocationCode'
import type { DecimalCoordinate, ParseError } from '../types'

export function parsePlusCode(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const code = input.trim().toUpperCase()

  if (!isValidOpenLocationCode(code)) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Invalid Open Location Code / Plus Code format'
      }
    }
  }

  if (isShortOpenLocationCode(code)) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Short Plus Codes require a nearby reference location and are not supported'
      }
    }
  }

  if (!isFullOpenLocationCode(code)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: 'Plus Code does not encode a valid latitude/longitude area'
      }
    }
  }

  try {
    const area = decodeOpenLocationCode(code)

    return {
      lat: area.latitudeCenter,
      lng: area.longitudeCenter
    }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to decode Plus Code: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
