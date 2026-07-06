/**
 * Parse Maidenhead Locator format
 * Supports: FN00aa (6 chars) | FN00aa12bc34de (14 chars)
 */

import {
  isValidCoordinate,
  normalizeInput,
  removeWhitespace
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseMaidenhead(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const locator = removeWhitespace(normalized).toUpperCase()

  const pattern = /^[A-R]{2}[0-9]{2}([A-X]{2}[0-9]{2}){0,2}([A-X]{2})?$/

  if (
    locator.length < 4 ||
    locator.length > 14 ||
    locator.length % 2 !== 0 ||
    !pattern.test(locator)
  ) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Invalid Maidenhead locator format'
      }
    }
  }

  try {
    let lng = -180
    let lat = -90
    let cellLng = 360
    let cellLat = 180

    for (let pairIndex = 0; pairIndex < locator.length / 2; pairIndex += 1) {
      const base = pairIndex === 0 ? 18 : pairIndex % 2 === 1 ? 10 : 24
      cellLng /= base
      cellLat /= base

      const offset = pairIndex * 2
      const lngIndex =
        pairIndex % 2 === 1
          ? parseInt(locator[offset])
          : locator.charCodeAt(offset) - 'A'.charCodeAt(0)
      const latIndex =
        pairIndex % 2 === 1
          ? parseInt(locator[offset + 1])
          : locator.charCodeAt(offset + 1) - 'A'.charCodeAt(0)

      lng += lngIndex * cellLng
      lat += latIndex * cellLat
    }

    lng += cellLng / 2
    lat += cellLat / 2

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
        message: `Failed to parse Maidenhead locator: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
