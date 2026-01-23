/**
 * Parse Geohash format
 * Supports: dr5ru7k28f (10 chars) | u4pruydq (8 chars)
 */

import * as geohash from 'ngeohash'

import {
  isValidCoordinate,
  normalizeInput,
  removeWhitespace
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseGeohash(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const hash = removeWhitespace(normalized).toLowerCase()

  // Validate geohash alphabet (no 'a', 'i', 'l', 'o')
  const geohashAlphabet = '0123456789bcdefghjkmnpqrstuvwxyz'
  const isValid = hash.split('').every((char) => geohashAlphabet.includes(char))

  if (!isValid || hash.length < 1 || hash.length > 12) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Invalid geohash format. Must be 1-12 characters using alphabet: 0-9, b-h, j-k, m-n, p-z'
      }
    }
  }

  try {
    const decoded = geohash.decode(hash)
    const lat = decoded.latitude
    const lng = decoded.longitude

    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: `Decoded coordinates out of range: ${lat}, ${lng}`
        }
      }
    }

    return { lat, lng }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to decode geohash: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
