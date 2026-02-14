/**
 * Universal Coordinate Parser
 * Main entry point for parsing any coordinate format and converting to all output formats
 */

import {
  toDDM,
  toDMS,
  toECEF,
  toGARS,
  toGeohash,
  toGeoJSON,
  toGEOREF,
  toMaidenhead,
  toMGRS,
  toPackedDDM,
  toPackedDMS,
  toUSNG,
  toUTM,
  toWKT
} from './converters'
import {
  getDegreePattern,
  isValidCoordinate,
  normalizeInput
} from './normalize'
import {
  detectFormat,
  parseDD,
  parseDDM,
  parseDMS,
  parseECEF,
  parseGARS,
  parseGeohash,
  parseLatLonTokenized,
  parseGeoJSON,
  parseGEOREF,
  parseMaidenhead,
  parseMGRS,
  parsePackedDDM,
  parsePackedDMS,
  parseUSNG,
  parseUTM,
  parseWKT
} from './parsers'
import type {
  ConversionOutput,
  CoordinateFormat,
  DecimalCoordinate,
  ParseError,
  ParseResult,
  PrecisionOptions
} from './types'

const UTM_MIN_LAT = -80
const UTM_MAX_LAT = 84
const UTM_UNSUPPORTED_VALUE = 'Not supported (outside UTM limits)'

function isWithinUtmLimits(lat: number): boolean {
  return lat >= UTM_MIN_LAT && lat <= UTM_MAX_LAT
}

/**
 * Convert a DecimalCoordinate to all output formats
 */
function convertToAllFormats(
  coord: DecimalCoordinate,
  detectedFormat: CoordinateFormat,
  order?: 'lat,lng' | 'lng,lat',
  options?: PrecisionOptions
): ConversionOutput {
  const { lat, lng, altitude } = coord
  const precision = options?.decimal ?? 6
  const withinUtmLimits = isWithinUtmLimits(lat)

  try {
    return {
      detectedFormat,
      order,
      decimal: {
        lat: parseFloat(lat.toFixed(precision)),
        lng: parseFloat(lng.toFixed(precision)),
        altitude
      },
      ddm: toDDM(lat, lng),
      dms: toDMS(lat, lng, options),
      packedDdm: toPackedDDM(lat, lng, options),
      packedDms: toPackedDMS(lat, lng, options),
      utm: withinUtmLimits ? toUTM(lat, lng, options) : UTM_UNSUPPORTED_VALUE,
      mgrs: withinUtmLimits ? toMGRS(lat, lng) : UTM_UNSUPPORTED_VALUE,
      usng: withinUtmLimits ? toUSNG(lat, lng) : UTM_UNSUPPORTED_VALUE,
      maidenhead: toMaidenhead(lat, lng, options),
      ecef: toECEF(lat, lng, altitude),
      geohash: toGeohash(lat, lng, options),
      gars: toGARS(lat, lng),
      georef: toGEOREF(lat, lng),
      geojson: toGeoJSON(lat, lng, altitude),
      wkt: toWKT(lat, lng, altitude)
    }
  } catch (error) {
    throw new Error(
      `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

/**
 * Check if coordinate order is ambiguous (both lat,lng and lng,lat are valid)
 */
function checkAmbiguity(val1: number, val2: number): boolean {
  const latLngValid = isValidCoordinate(val1, val2)
  const lngLatValid = isValidCoordinate(val2, val1)

  return latLngValid && lngLatValid
}

/**
 * Parse coordinates in any supported format and convert to all output formats
 */
export function parseUniversal(
  input: string,
  options?: PrecisionOptions & {
    overrideFormat?: CoordinateFormat
    useTokenParser?: boolean
  }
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
  const format = options?.overrideFormat || detectFormat(normalized)

  // Detect the original order before parsing
  let originalOrder: 'lat,lng' | 'lng,lat' | undefined

  const degreePattern = getDegreePattern()

  if (format === 'DD') {
    // Pattern that handles degree symbols and optional direction letters
    // After normalization, degree symbols are standardized to °
    const ddPattern = new RegExp(
      `^([+-]?\\d+\\.?\\d*)\\s*${degreePattern}?\\s*([NSEW])?\\s+([+-]?\\d+\\.?\\d*)\\s*${degreePattern}?\\s*([NSEW])?`,
      'i'
    )
    const match = normalized.match(ddPattern)
    if (match) {
      const [, val1Str, dir1, val2Str, dir2] = match
      const val1 = parseFloat(val1Str)
      const val2 = parseFloat(val2Str)

      // If there are direction letters, use them to determine order
      if (dir1 || dir2) {
        const direction1 = dir1?.toUpperCase()
        const direction2 = dir2?.toUpperCase()

        if (direction1 === 'N' || direction1 === 'S') {
          originalOrder = 'lat,lng'
        } else if (direction1 === 'E' || direction1 === 'W') {
          originalOrder = 'lng,lat'
        }
      } else {
        // No direction letters - check which order makes sense
        const latLngValid = isValidCoordinate(val1, val2)
        const lngLatValid = isValidCoordinate(val2, val1)

        if (latLngValid && !lngLatValid) {
          originalOrder = 'lat,lng'
        } else if (lngLatValid && !latLngValid) {
          originalOrder = 'lng,lat'
        }
        // If both valid, originalOrder stays undefined and we show ambiguous results
      }
    }
  } else if (
    format === 'DDM' ||
    format === 'DMS' ||
    format === 'DDM_PACKED' ||
    format === 'DMS_PACKED'
  ) {
    // For DDM/DMS, detect order based on direction letters
    // Check which direction letter appears first in the input
    const firstNS = normalized.search(/[NS]/i)
    const firstEW = normalized.search(/[EW]/i)

    if (firstNS !== -1 && firstEW !== -1) {
      // Both found, check which comes first
      if (firstNS < firstEW) {
        originalOrder = 'lat,lng'
      } else {
        originalOrder = 'lng,lat'
      }
    } else if (firstNS !== -1) {
      // Only N/S found, assume it's first coordinate
      originalOrder = 'lat,lng'
    } else if (firstEW !== -1) {
      // Only E/W found, assume it's first coordinate
      originalOrder = 'lng,lat'
    }
  } else if (format === 'GeoJSON' || format === 'WKT') {
    // GeoJSON and WKT always use [lng, lat] order by specification
    originalOrder = 'lng,lat'
  }

  let parseResult: DecimalCoordinate | { error: ParseError }

  // Parse based on detected format
  switch (format) {
    case 'DD':
      if (options?.useTokenParser) {
        parseResult = parseLatLonTokenized(normalized, {
          format: 'DD',
          originalOrder
        })
        if ('error' in parseResult && parseResult.error.code === 'INVALID_FORMAT') {
          parseResult = parseDD(normalized)
        }
      } else {
        parseResult = parseDD(normalized)
      }
      break
    case 'DDM':
      if (options?.useTokenParser) {
        parseResult = parseLatLonTokenized(normalized, {
          format: 'DDM',
          originalOrder
        })
        if ('error' in parseResult && parseResult.error.code === 'INVALID_FORMAT') {
          parseResult = parseDDM(normalized)
        }
      } else {
        parseResult = parseDDM(normalized)
      }
      break
    case 'DMS':
      if (options?.useTokenParser) {
        parseResult = parseLatLonTokenized(normalized, {
          format: 'DMS',
          originalOrder
        })
        if ('error' in parseResult && parseResult.error.code === 'INVALID_FORMAT') {
          parseResult = parseDMS(normalized)
        }
      } else {
        parseResult = parseDMS(normalized)
      }
      break
    case 'DDM_PACKED':
      if (options?.useTokenParser) {
        parseResult = parseLatLonTokenized(normalized, {
          format: 'DDM_PACKED',
          originalOrder
        })
        if ('error' in parseResult && parseResult.error.code === 'INVALID_FORMAT') {
          parseResult = parsePackedDDM(normalized)
        }
      } else {
        parseResult = parsePackedDDM(normalized)
      }
      break
    case 'DMS_PACKED':
      if (options?.useTokenParser) {
        parseResult = parseLatLonTokenized(normalized, {
          format: 'DMS_PACKED',
          originalOrder
        })
        if ('error' in parseResult && parseResult.error.code === 'INVALID_FORMAT') {
          parseResult = parsePackedDMS(normalized)
        }
      } else {
        parseResult = parsePackedDMS(normalized)
      }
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

  // Check for ambiguity (only for DD format with simple two or three numbers)
  if (format === 'DD' && originalOrder === undefined) {
    const simplePattern = new RegExp(
      `^([+-]?\\d+\\.?\\d*)\\s*${degreePattern}?\\s+([+-]?\\d+\\.?\\d*)\\s*${degreePattern}?(?:\\s+([+-]?\\d+\\.?\\d*)(?:\\s*m)?)?$`
    )

    const match = normalized.match(simplePattern)

    if (match) {
      const val1 = parseFloat(match[1])
      const val2 = parseFloat(match[2])
      const altitude = match[3] ? parseFloat(match[3]) : undefined

      const hasDirection = /[NSEW]/i.test(normalized)

      if (!hasDirection && checkAmbiguity(val1, val2)) {
        try {
          const latLngOutput = convertToAllFormats(
            { lat: val1, lng: val2, altitude },
            format,
            'lat,lng',
            options
          )
          const lngLatOutput = convertToAllFormats(
            { lat: val2, lng: val1, altitude },
            format,
            'lng,lat',
            options
          )

          const latLngInterpretation = {
            ...latLngOutput,
            order: 'lat,lng' as const
          }
          const lngLatInterpretation = {
            ...lngLatOutput,
            order: 'lng,lat' as const
          }

          return {
            detectedFormat: format,
            interpretations: [latLngInterpretation, lngLatInterpretation]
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

  // Return single interpretation with the detected order
  try {
    return convertToAllFormats(coord, format, originalOrder, options)
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
