/**
 * Parse GEOREF (World Geographic Reference System) format
 * Supports: PGAM16281221 (full precision) | PGAM1628 (minute precision)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { normalizeInput, removeWhitespace, isValidCoordinate } from '../normalize'

export function parseGEOREF(input: string): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)
  const georef = removeWhitespace(normalized).toUpperCase()
  
  // GEOREF format: 4 letters (2 for 15° lng cell, 2 for 15° lat cell) + 
  //                4 letters (2 for 1° lng subcell, 2 for 1° lat subcell) +
  //                optional digits for minutes
  const pattern = /^([A-Z]{4})(\d{4,8})$/
  const match = georef.match(pattern)
  
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Invalid GEOREF format. Expected: 4 letters + 4-8 digits'
      }
    }
  }
  
  const [, letters, digits] = match
  
  try {
    // Skip 'I' and 'O' in alphabet
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
    
    // First two letters: 15° longitude cell (A-Z at equator, wrapping)
    const lngCell1 = alphabet.indexOf(letters[0])
    const latCell1 = alphabet.indexOf(letters[1])
    
    // Next two letters: 1° subcell within the 15° cell
    const lngCell2 = alphabet.indexOf(letters[2])
    const latCell2 = alphabet.indexOf(letters[3])
    
    if (lngCell1 === -1 || latCell1 === -1 || lngCell2 === -1 || latCell2 === -1) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Invalid GEOREF letters. Use A-Z excluding I and O'
        }
      }
    }
    
    // Calculate base longitude and latitude
    let lng = -180 + (lngCell1 * 15) + lngCell2
    let lat = -90 + (latCell1 * 15) + latCell2
    
    // Parse minute digits
    const minuteDigits = digits.length
    if (minuteDigits >= 4) {
      const lngMinutes = parseInt(digits.substring(0, 2))
      const latMinutes = parseInt(digits.substring(2, 4))
      lng += lngMinutes / 60
      lat += latMinutes / 60
    }
    
    // Optional decimal minutes (hundredths)
    if (minuteDigits >= 8) {
      const lngDecimals = parseInt(digits.substring(4, 6))
      const latDecimals = parseInt(digits.substring(6, 8))
      lng += lngDecimals / 6000
      lat += latDecimals / 6000
    }
    
    // Return center of the cell if no decimal minutes
    if (minuteDigits === 4) {
      lng += 0.5 / 60  // Center of minute cell
      lat += 0.5 / 60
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
        message: `Failed to parse GEOREF coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
