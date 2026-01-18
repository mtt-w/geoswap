/**
 * Parse Maidenhead Locator format
 * Supports: FN00aa (6 chars) | FN00aa12bc (10 chars)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, removeWhitespace, isValidCoordinate } from '../normalize'

export function parseMaidenhead(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const locator = removeWhitespace(normalized).toUpperCase()
  
  // Validate format: 2 letters, 2 numbers, then optional pairs of 2 letters, 2 numbers
  const pattern = /^[A-R]{2}[0-9]{2}([A-X]{2}([0-9]{2}([A-X]{2})?)?)?$/
  
  if (!pattern.test(locator)) {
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
    
    // Field (first 2 letters): 20° longitude × 10° latitude
    const field1 = locator.charCodeAt(0) - 'A'.charCodeAt(0)
    const field2 = locator.charCodeAt(1) - 'A'.charCodeAt(0)
    lng += field1 * 20
    lat += field2 * 10
    
    // Square (next 2 numbers): 2° longitude × 1° latitude
    const square1 = parseInt(locator[2])
    const square2 = parseInt(locator[3])
    lng += square1 * 2
    lat += square2 * 1
    
    if (locator.length >= 6) {
      // Subsquare (next 2 letters): 5' longitude × 2.5' latitude
      const subsquare1 = locator.charCodeAt(4) - 'A'.charCodeAt(0)
      const subsquare2 = locator.charCodeAt(5) - 'A'.charCodeAt(0)
      lng += subsquare1 * (2 / 24)
      lat += subsquare2 * (1 / 24)
    }
    
    if (locator.length >= 8) {
      // Extended square (next 2 numbers): 30" longitude × 15" latitude
      const ext1 = parseInt(locator[6])
      const ext2 = parseInt(locator[7])
      lng += ext1 * (2 / 24 / 10)
      lat += ext2 * (1 / 24 / 10)
    }
    
    if (locator.length >= 10) {
      // Extended subsquare (next 2 letters): 1.25" longitude × 0.625" latitude
      const extsub1 = locator.charCodeAt(8) - 'A'.charCodeAt(0)
      const extsub2 = locator.charCodeAt(9) - 'A'.charCodeAt(0)
      lng += extsub1 * (2 / 24 / 10 / 24)
      lat += extsub2 * (1 / 24 / 10 / 24)
    }
    
    // Return center of the grid square
    if (locator.length === 4) {
      lng += 1  // Center of 2° square
      lat += 0.5  // Center of 1° square
    } else if (locator.length === 6) {
      lng += (2 / 24) / 2  // Center of subsquare
      lat += (1 / 24) / 2
    } else if (locator.length === 8) {
      lng += (2 / 24 / 10) / 2  // Center of extended square
      lat += (1 / 24 / 10) / 2
    } else if (locator.length === 10) {
      lng += (2 / 24 / 10 / 24) / 2  // Center of extended subsquare
      lat += (1 / 24 / 10 / 24) / 2
    }
    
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
