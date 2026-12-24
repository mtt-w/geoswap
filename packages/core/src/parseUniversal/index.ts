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
  toUPS,
  toUSNG,
  toUTM,
  toWKT
} from './converters'
import { normalizeCoordinateInput } from './normalize'
import {
  detectFormat,
  parseCoordinateLink,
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

// Outside these latitudes the UTM output holds UPS instead.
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
      utm: withinUtmLimits
        ? toUTM(lat, lng, options)
        : toUPS(lat, lng, options),
      mgrs: toMGRS(lat, lng, options),
      usng: toUSNG(lat, lng, options),
      maidenhead: toMaidenhead(lat, lng, options),
      ecef: toECEF(lat, lng, altitude),
      geohash: toGeohash(lat, lng, options),
      plusCode: toPlusCode(lat, lng, options),
      gars: toGARS(lat, lng),
      georef: toGEOREF(lat, lng, options),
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
      return withinUtmLimits
        ? toUTM(lat, lng, options)
        : toUPS(lat, lng, options)
    case 'MGRS':
      return toMGRS(lat, lng, options)
    case 'USNG':
      return toUSNG(lat, lng, options)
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
      return toGEOREF(lat, lng, options)
    case 'GeoJSON':
      return JSON.stringify(toGeoJSON(lat, lng, altitude))
    case 'WKT':
      return toWKT(lat, lng, altitude)
  }
}

type DecimalParseResult =
  | {
      detectedFormat: CoordinateFormat
      order?: CoordinateOrder
      coordinate: DecimalCoordinate
      utmBandAlternative?: DecimalCoordinate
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
 * conversion. Unordered pairs can produce two distinct readings.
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

  // Links and labeled inputs define their own order and separators.
  // Read them before normalization changes the punctuation.
  const explicit = parseCoordinateLink(input) ?? parseLabeledLatLon(input)
  if (explicit) {
    const overrideFormat = options?.overrideFormat
    if (
      !('error' in explicit) &&
      overrideFormat &&
      overrideFormat !== explicit.detectedFormat
    ) {
      return {
        error: {
          code: 'INVALID_FORMAT',
          message: `Expected ${overrideFormat} but found ${explicit.detectedFormat}`
        }
      }
    }
    return explicit
  }

  const normalized = normalizeCoordinateInput(input)
  if (typeof normalized !== 'string') return normalized
  const format = options?.overrideFormat || detectFormat(normalized)
  let parseResult: DecimalCoordinate | { error: ParseError }

  switch (format) {
    case 'DD':
    case 'DDM':
    case 'DMS':
    case 'DDM_PACKED':
    case 'DMS_PACKED': {
      const parsed = parseLatLonTokenized(normalized, format)
      if ('error' in parsed) return parsed

      // Only the tokenizer knows which directions belong to the numbers.
      // Compare before display rounding so nearby points stay distinct.
      const { coordinate, order } = parsed
      const { lat, lng, altitude } = coordinate
      if (!order && lat !== lng) {
        return {
          detectedFormat: format,
          interpretations: [
            { order: 'lat,lng', coordinate },
            { order: 'lng,lat', coordinate: { lat: lng, lng: lat, altitude } }
          ]
        }
      }
      return { detectedFormat: format, order, coordinate }
    }
    case 'UTM':
      return parseUTM(normalized)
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

  const order = format === 'GeoJSON' || format === 'WKT' ? 'lng,lat' : undefined
  return { detectedFormat: format, order, coordinate: parseResult }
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

  try {
    const convert = (coordinate: DecimalCoordinate) =>
      convertToAllFormats(
        coordinate,
        parsed.detectedFormat,
        parsed.order,
        options
      )
    const result = convert(parsed.coordinate)
    return parsed.utmBandAlternative
      ? { ...result, utmBandAlternative: convert(parsed.utmBandAlternative) }
      : result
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

    const convert = (coordinate: DecimalCoordinate) => ({
      detectedFormat,
      order: parsed.order,
      value: convertToFormat(coordinate, outputFormat, options)
    })
    const result = convert(parsed.coordinate)
    return parsed.utmBandAlternative
      ? { ...result, utmBandAlternative: convert(parsed.utmBandAlternative) }
      : result
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}
