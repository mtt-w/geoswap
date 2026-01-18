/**
 * Universal Coordinate Parser
 * Main entry point for parsing any coordinate format and converting to all output formats
 */

import type { ParseResult, ConversionOutput, PrecisionOptions, DecimalCoordinate, ParseError } from './types'
import { normalizeInput, isValidCoordinate } from './normalize'
import {
  detectFormat,
  parseDD,
  parseDDM,
  parseDMS,
  parseUTM,
  parseMGRS,
  parseUSNG,
  parseMaidenhead,
  parseECEF,
  parseGeohash,
  parseGARS,
  parseGEOREF,
  parseGeoJSON,
  parseWKT
} from './parsers'
import {
  toDDM,
  toDMS,
  toUTM,
  toMGRS,
  toUSNG,
  toMaidenhead,
  toECEF,
  toGeohash,
  toGARS,
  toGEOREF,
  toGeoJSON,
  toWKT
} from './converters'

/**
 * Convert a DecimalCoordinate to all output formats
 */
function convertToAllFormats(
  coord: DecimalCoordinate,
  options?: PrecisionOptions
): ConversionOutput {
  const { lat, lng, altitude } = coord
  const precision = options?.decimal ?? 6
  
  try {
    return {
      decimal: {
        lat: parseFloat(lat.toFixed(precision)),
        lng: parseFloat(lng.toFixed(precision)),
        altitude
      },
      ddm: toDDM(lat, lng),
      dms: toDMS(lat, lng, options),
      utm: toUTM(lat, lng, options),
      mgrs: toMGRS(lat, lng),
      usng: toUSNG(lat, lng),
      maidenhead: toMaidenhead(lat, lng, options),
      ecef: toECEF(lat, lng, altitude),
      geohash: toGeohash(lat, lng, options),
      gars: toGARS(lat, lng),
      georef: toGEOREF(lat, lng),
      geojson: toGeoJSON(lat, lng, altitude),
      wkt: toWKT(lat, lng, altitude)
    }
  } catch (error) {
    throw new Error(`Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Check if coordinate order is ambiguous (both lat,lng and lng,lat are valid)
 */
function checkAmbiguity(val1: number, val2: number): boolean {
  // Both interpretations must be geometrically valid
  const latLngValid = isValidCoordinate(val1, val2)
  const lngLatValid = isValidCoordinate(val2, val1)
  
  return latLngValid && lngLatValid
}

/**
 * Parse coordinates in any supported format and convert to all output formats
 */
export function parseUniversal(
  input: string,
  options?: PrecisionOptions
): ParseResult {
  // Handle empty input
  if (!input || input.trim() === '') {
    return {
      error: {
        code: 'EMPTY_INPUT',
        message: 'No input provided'
      }
    }
  }
  
  const normalized = normalizeInput(input)
  const format = detectFormat(normalized)
  
  let parseResult: DecimalCoordinate | { error: ParseError }
  
  // Parse based on detected format
  switch (format) {
    case 'DD':
      parseResult = parseDD(normalized)
      break
    case 'DDM':
      parseResult = parseDDM(normalized)
      break
    case 'DMS':
      parseResult = parseDMS(normalized)
      break
    case 'UTM':
      parseResult = parseUTM(normalized)
      break
    case 'MGRS':
      parseResult = parseMGRS(normalized)
      break
    case 'USNG':
      parseResult = parseUSNG(normalized)
      break
    case 'Maidenhead':
      parseResult = parseMaidenhead(normalized)
      break
    case 'ECEF':
      parseResult = parseECEF(normalized)
      break
    case 'Geohash':
      parseResult = parseGeohash(normalized)
      break
    case 'GARS':
      parseResult = parseGARS(normalized)
      break
    case 'GEOREF':
      parseResult = parseGEOREF(normalized)
      break
    case 'GeoJSON':
      parseResult = parseGeoJSON(normalized)
      break
    case 'WKT':
      parseResult = parseWKT(normalized)
      break
    default:
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: 'Could not detect a valid coordinate format'
        }
      }
  }
  
  // Check for parse errors
  if ('error' in parseResult) {
    return parseResult
  }
  
  const coord = parseResult as DecimalCoordinate
  
  // Check for ambiguity (only for DD format with simple two numbers)
  if (format === 'DD') {
    // Try to detect if this was a simple two-number input
    const simplePattern = /^([+-]?\d+\.?\d*)[,\s]+([+-]?\d+\.?\d*)$/
    const match = normalized.match(simplePattern)
    
    if (match) {
      const val1 = parseFloat(match[1])
      const val2 = parseFloat(match[2])
      
      // Check if no direction letters were present (making it ambiguous)
      const hasDirection = /[NSEW]/i.test(normalized)
      
      if (!hasDirection && checkAmbiguity(val1, val2)) {
        // Return both interpretations
        try {
          const latLngOutput = convertToAllFormats({ lat: val1, lng: val2, altitude: coord.altitude }, options)
          const lngLatOutput = convertToAllFormats({ lat: val2, lng: val1, altitude: coord.altitude }, options)
          
          return {
            interpretations: [
              { order: 'lat,lng', ...latLngOutput },
              { order: 'lng,lat', ...lngLatOutput }
            ]
          }
        } catch (error) {
          return {
            error: {
              code: 'INVALID_FORMAT',
              message: `Failed to process ambiguous coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          }
        }
      }
    }
  }
  
  // Return single interpretation
  try {
    return convertToAllFormats(coord, options)
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
