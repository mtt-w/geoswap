/**
 * Parse GEOREF (World Geographic Reference System) format.
 */

import { normalizeInput, removeWhitespace } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

const longitudeZones = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const latitudeZones = 'ABCDEFGHJKLM'
const degreeLetters = 'ABCDEFGHJKLMNPQ'

export function parseGEOREF(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const georef = removeWhitespace(normalizeInput(input)).toUpperCase()
  const match = georef.match(/^([A-Z]{4})(\d{4}|\d{6}|\d{8})$/)
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Expected 4 GEOREF letters followed by 4, 6 or 8 digits'
      }
    }
  }

  const [, letters, digits] = match
  const lngZone = longitudeZones.indexOf(letters[0])
  const latZone = latitudeZones.indexOf(letters[1])
  const lngDegree = degreeLetters.indexOf(letters[2])
  const latDegree = degreeLetters.indexOf(letters[3])
  if (lngZone < 0 || latZone < 0 || lngDegree < 0 || latDegree < 0) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Invalid GEOREF zone or degree letters'
      }
    }
  }

  // Each half starts with two whole minute digits. Keep the fractional
  // digits as integer units until the final conversion to degrees.
  const width = digits.length / 2
  const unitsPerDegree = 60 * 10 ** (width - 2)
  const lngUnits = Number(digits.slice(0, width))
  const latUnits = Number(digits.slice(width))
  if (lngUnits >= unitsPerDegree || latUnits >= unitsPerDegree) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: 'GEOREF minutes must be less than 60'
      }
    }
  }

  // Preserve the whole-minute cell center and fractional-minute SW corner.
  const offset = width === 2 ? 0.5 : 0
  const west = lngZone * 15 + lngDegree - 180
  const south = latZone * 15 + latDegree - 90
  return {
    lat: (south * unitsPerDegree + latUnits + offset) / unitsPerDegree,
    lng: (west * unitsPerDegree + lngUnits + offset) / unitsPerDegree
  }
}
