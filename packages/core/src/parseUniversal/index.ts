/**
 * Universal Coordinate Parser
 * Main entry point for parsing any coordinate format and converting to all output formats
 */

import { formatNumberPrecision } from '../formatNumber'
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
  toPlusCode,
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
  parseECEF,
  parseGARS,
  parseGeohash,
  parseGeoJSON,
  parseGEOREF,
  parseLabeledLatLon,
  parseLatLonTokenized,
  parseMaidenhead,
  parseMGRS,
  parsePlusCode,
  parseUSNG,
  parseUTM,
  parseWKT
} from './parsers'
import type {
  ConversionOutput,
  ConvertResult,
  CoordinateFormat,
  CoordinateOrder,
  DecimalCoordinate,
  OutputCoordinateFormat,
  ParseError,
  ParseResult,
  PrecisionOptions
} from './types'

const UTM_MIN_LAT = -80
const UTM_MAX_LAT = 84
/** What UTM, MGRS, and USNG hold for a point outside the UTM latitudes. */
export const UTM_UNSUPPORTED_VALUE = 'Not supported (outside UTM limits)'

function isWithinUtmLimits(lat: number): boolean {
  return lat >= UTM_MIN_LAT && lat <= UTM_MAX_LAT
}

/**
 * Convert a DecimalCoordinate to all output formats
 */
function convertToAllFormats(
  coord: DecimalCoordinate,
  detectedFormat: CoordinateFormat,
  order?: CoordinateOrder,
  options?: PrecisionOptions
): ConversionOutput {
  const { lat, lng } = coord
  const altitude =
    options?.preserveAltitude === false ? undefined : coord.altitude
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
      ddm: toDDM(lat, lng, options),
      dms: toDMS(lat, lng, options),
      packedDdm: toPackedDDM(lat, lng, options),
      packedDms: toPackedDMS(lat, lng, options),
      utm: withinUtmLimits ? toUTM(lat, lng, options) : UTM_UNSUPPORTED_VALUE,
      mgrs: withinUtmLimits ? toMGRS(lat, lng, options) : UTM_UNSUPPORTED_VALUE,
      usng: withinUtmLimits ? toUSNG(lat, lng, options) : UTM_UNSUPPORTED_VALUE,
      maidenhead: toMaidenhead(lat, lng, options),
      ecef: toECEF(lat, lng, altitude),
      geohash: toGeohash(lat, lng, options),
      plusCode: toPlusCode(lat, lng, options),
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
 * Convert a DecimalCoordinate to one output format, as the same string
 * the conversion sheet shows for it
 */
function convertToFormat(
  coord: DecimalCoordinate,
  format: OutputCoordinateFormat,
  options?: PrecisionOptions
): string {
  const { lat, lng } = coord
  const altitude =
    options?.preserveAltitude === false ? undefined : coord.altitude
  const padDecimals = options?.padDecimals ?? false
  const withinUtmLimits = isWithinUtmLimits(lat)

  switch (format) {
    case 'DD': {
      const precision = options?.decimal ?? 6
      const value = `${formatNumberPrecision(lat, precision, padDecimals)}, ${formatNumberPrecision(lng, precision, padDecimals)}`
      return altitude === undefined ? value : `${value}, ${altitude}`
    }
    case 'DDM': {
      const ddm = toDDM(lat, lng, options)
      return `${ddm.lat}, ${ddm.lng}`
    }
    case 'DMS': {
      const dms = toDMS(lat, lng, options)
      return `${dms.lat}, ${dms.lng}`
    }
    case 'DDM_PACKED':
      return toPackedDDM(lat, lng, options)
    case 'DMS_PACKED':
      return toPackedDMS(lat, lng, options)
    case 'UTM':
      return withinUtmLimits ? toUTM(lat, lng, options) : UTM_UNSUPPORTED_VALUE
    case 'MGRS':
      return withinUtmLimits ? toMGRS(lat, lng, options) : UTM_UNSUPPORTED_VALUE
    case 'USNG':
      return withinUtmLimits ? toUSNG(lat, lng, options) : UTM_UNSUPPORTED_VALUE
    case 'Maidenhead':
      return toMaidenhead(lat, lng, options)
    case 'ECEF': {
      const precision = options?.ecef ?? 2
      const { x, y, z } = toECEF(lat, lng, altitude)
      return [x, y, z]
        .map((axis) => formatNumberPrecision(axis, precision, padDecimals))
        .join(', ')
    }
    case 'Geohash':
      return toGeohash(lat, lng, options)
    case 'PlusCode':
      return toPlusCode(lat, lng, options)
    case 'GARS':
      return toGARS(lat, lng)
    case 'GEOREF':
      return toGEOREF(lat, lng)
    case 'GeoJSON':
      return JSON.stringify(toGeoJSON(lat, lng, altitude))
    case 'WKT':
      return toWKT(lat, lng, altitude)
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

type DecimalParseResult =
  | {
      detectedFormat: CoordinateFormat
      order?: CoordinateOrder
      coordinate: DecimalCoordinate
    }
  | {
      detectedFormat: CoordinateFormat
      interpretations: [
        { order: 'lat,lng'; coordinate: DecimalCoordinate },
        { order: 'lng,lat'; coordinate: DecimalCoordinate }
      ]
    }
  | { error: ParseError }

/**
 * Parse coordinates in any supported format to decimal degrees, before any
 * conversion. Ambiguous plain DD input returns both interpretations.
 */
function parseToDecimal(
  input: string,
  options?: { overrideFormat?: CoordinateFormat }
): DecimalParseResult {
  // Handle empty input
  if (!input || input.trim() === '') {
    return {
      error: {
        code: 'EMPTY_INPUT',
        message: 'No input provided'
      }
    }
  }

  // Labeled input (`lat: 40.4, lng: -79.9`) is read before normalization
  // changes its quotes and separators. Its keys fix the order, so it is
  // never ambiguous.
  const labeled = parseLabeledLatLon(input)
  if (labeled) {
    const overrideFormat = options?.overrideFormat
    if (
      !('error' in labeled) &&
      overrideFormat &&
      overrideFormat !== labeled.detectedFormat
    ) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: `Labeled coordinates are ${labeled.detectedFormat}, not ${overrideFormat}`
        }
      }
    }
    return labeled
  }

  const normalized = normalizeInput(input)
  const format = options?.overrideFormat || detectFormat(normalized)

  // Detect the original order before parsing
  let originalOrder: CoordinateOrder | undefined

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
      parseResult = parseLatLonTokenized(normalized, {
        format: 'DD',
        originalOrder
      })
      break
    case 'DDM':
      parseResult = parseLatLonTokenized(normalized, {
        format: 'DDM',
        originalOrder
      })
      break
    case 'DMS':
      parseResult = parseLatLonTokenized(normalized, {
        format: 'DMS',
        originalOrder
      })
      break
    case 'DDM_PACKED':
      parseResult = parseLatLonTokenized(normalized, {
        format: 'DDM_PACKED',
        originalOrder
      })
      break
    case 'DMS_PACKED':
      parseResult = parseLatLonTokenized(normalized, {
        format: 'DMS_PACKED',
        originalOrder
      })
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
    case 'PlusCode':
      parseResult = parsePlusCode(normalized)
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
        return {
          detectedFormat: format,
          interpretations: [
            {
              order: 'lat,lng',
              coordinate: { lat: val1, lng: val2, altitude }
            },
            { order: 'lng,lat', coordinate: { lat: val2, lng: val1, altitude } }
          ]
        }
      }
    }
  }

  // Return single interpretation with the detected order
  return { detectedFormat: format, order: originalOrder, coordinate: coord }
}

/**
 * Parse coordinates in any supported format and convert to all output formats
 */
export function parseUniversal(
  input: string,
  options?: PrecisionOptions & { overrideFormat?: CoordinateFormat }
): ParseResult {
  const parsed = parseToDecimal(input, options)

  if ('error' in parsed) {
    return parsed
  }

  if ('interpretations' in parsed) {
    const [latLng, lngLat] = parsed.interpretations

    try {
      return {
        detectedFormat: parsed.detectedFormat,
        interpretations: [
          {
            ...convertToAllFormats(
              latLng.coordinate,
              parsed.detectedFormat,
              'lat,lng',
              options
            ),
            order: 'lat,lng'
          },
          {
            ...convertToAllFormats(
              lngLat.coordinate,
              parsed.detectedFormat,
              'lng,lat',
              options
            ),
            order: 'lng,lat'
          }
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

  // Return single interpretation with the detected order
  try {
    return convertToAllFormats(
      parsed.coordinate,
      parsed.detectedFormat,
      parsed.order,
      options
    )
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}

/**
 * Parse coordinates in any supported format and convert to one output format
 */
export function convertCoordinate(
  input: string,
  outputFormat: OutputCoordinateFormat,
  options?: PrecisionOptions
): ConvertResult {
  const parsed = parseToDecimal(input)

  if ('error' in parsed) {
    return parsed
  }

  const { detectedFormat } = parsed

  try {
    if ('interpretations' in parsed) {
      const [latLng, lngLat] = parsed.interpretations

      return {
        detectedFormat,
        interpretations: [
          {
            detectedFormat,
            order: 'lat,lng',
            value: convertToFormat(latLng.coordinate, outputFormat, options)
          },
          {
            detectedFormat,
            order: 'lng,lat',
            value: convertToFormat(lngLat.coordinate, outputFormat, options)
          }
        ]
      }
    }

    return {
      detectedFormat,
      order: parsed.order,
      value: convertToFormat(parsed.coordinate, outputFormat, options)
    }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
