/**
 * Parse packed Degrees Minutes Seconds (DMS) format
 * Supports: 400722.8N740722.8W | N400722.8W740722.8
 */

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

const parsePackedDms = (value: string, isLat: boolean): number => {
  const [whole, fraction] = value.split('.')
  const digits = whole.length
  const degLen = isLat ? 2 : digits <= 6 ? 2 : 3
  const deg = parseInt(whole.slice(0, degLen), 10)
  const min = parseInt(whole.slice(degLen, degLen + 2), 10)
  const sec = parseFloat(
    `${whole.slice(degLen + 2)}${fraction ? `.${fraction}` : ''}`
  )
  return deg + min / 60 + sec / 3600
}

export function parsePackedDMS(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const trailingPattern =
    /^(\d{6,8}(?:\.\d+)?)([NSEW])\s*(\d{6,8}(?:\.\d+)?)([NSEW])(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
  const leadingPattern =
    /^([NSEW])(\d{6,8}(?:\.\d+)?)\s*([NSEW])(\d{6,8}(?:\.\d+)?)(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i

  const parseComponent = (packed: string, dir: string) => {
    const isLat = /[NS]/i.test(dir)
    const value = parsePackedDms(packed, isLat)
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
          message: 'Could not parse as packed DMS format'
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
          message: 'Could not parse as packed DMS format'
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
      message: 'Could not parse as packed DMS format'
    }
  }
}
