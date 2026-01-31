/**
 * Parse packed Degrees Decimal Minutes (DDM) format
 * Supports: 4007.38N7407.38W | N4007.38W7407.38
 */

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

const parsePackedValue = (value: string): number => {
  const [whole, fraction] = value.split('.')
  const minutesPart = `${whole.slice(-2)}${fraction ? `.${fraction}` : ''}`
  const degreesPart = whole.slice(0, -2)
  const degrees = parseInt(degreesPart, 10)
  const minutes = parseFloat(minutesPart)
  return degrees + minutes / 60
}

export function parsePackedDDM(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const trailingPattern =
    /^(\d{4,5}(?:\.\d+)?)([NSEW])\s*(\d{4,5}(?:\.\d+)?)([NSEW])(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
  const leadingPattern =
    /^([NSEW])(\d{4,5}(?:\.\d+)?)\s*([NSEW])(\d{4,5}(?:\.\d+)?)(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i

  const parseComponent = (packed: string, dir: string) => {
    const isLat = /[NS]/i.test(dir)
    const value = parsePackedValue(packed)
    const signed =
      dir.toUpperCase() === 'S' || dir.toUpperCase() === 'W'
        ? -Math.abs(value)
        : Math.abs(value)
    return { value: signed, isLat }
  }

  const trailingMatch = normalized.match(trailingPattern)
  if (trailingMatch) {
    const [, value1, dir1, value2, dir2, altVal] = trailingMatch
    const comp1 = parseComponent(value1, dir1)
    const comp2 = parseComponent(value2, dir2)

    if (comp1.isLat === comp2.isLat) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Could not parse as packed DDM format'
        }
      }
    }

    const lat = comp1.isLat ? comp1.value : comp2.value
    const lng = comp1.isLat ? comp2.value : comp1.value
    const altitude = altVal ? parseFloat(altVal) : undefined

    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
        }
      }
    }

    return { lat, lng, altitude }
  }

  const leadingMatch = normalized.match(leadingPattern)
  if (leadingMatch) {
    const [, dir1, value1, dir2, value2, altVal] = leadingMatch
    const comp1 = parseComponent(value1, dir1)
    const comp2 = parseComponent(value2, dir2)

    if (comp1.isLat === comp2.isLat) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Could not parse as packed DDM format'
        }
      }
    }

    const lat = comp1.isLat ? comp1.value : comp2.value
    const lng = comp1.isLat ? comp2.value : comp1.value
    const altitude = altVal ? parseFloat(altVal) : undefined

    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
        }
      }
    }

    return { lat, lng, altitude }
  }

  return {
    error: {
      code: 'INVALID_FORMAT',
      message: 'Could not parse as packed DDM format'
    }
  }
}
