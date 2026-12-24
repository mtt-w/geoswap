/**
 * Parse UTM (Universal Transverse Mercator) format
 * Supports: 17 N 589138.14 4477813.19 | 17N 589138 4477813 | 31U 452483 5411728
 * or easting first: 554577,4183342,10S
 * and, in the polar regions UTM leaves out, UPS: Z 2426773mE 1530125mN
 */

import Utm from 'geodesy/utm.js'

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'
import { hasUPSAltitude, isUPS, parseUPS } from './parseUPS'

const UTM_BANDS = 'CDEFGHJKLMNPQRSTUVWX'
// A trailing altitude must reach the UTM error below. Keep the same
// five-digit minimum for eastings that might otherwise be a lat/lon angle.
const zoneFirst =
  /^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d+(?:\.\d*)?)\s+(\d+(?:\.\d*)?)(?:\s+([+-]?\d+(?:\.\d*)?)\s*m?)?$/i
const eastingFirst =
  /^(\d{5,}(?:\.\d*)?)\s+(\d+(?:\.\d*)?)\s+(\d{1,2})\s*([C-HJ-NP-X])(?:\s+([+-]?\d+(?:\.\d*)?)\s*m?)?$/i

function utmParts(normalized: string) {
  const first = normalized.match(zoneFirst)
  if (first) {
    const [, zone, designator, easting, northing, altitude] = first
    if (altitude !== undefined && easting.split('.')[0].length < 5) return null
    return { zone, designator, easting, northing, altitude }
  }
  const last = normalized.match(eastingFirst)
  if (!last) return null
  const [, easting, northing, zone, designator, altitude] = last
  return { zone, designator, easting, northing, altitude }
}

export function isUTM(normalized: string): boolean {
  return utmParts(normalized) !== null
}

function latitudeBandToHemisphere(band: string): 'N' | 'S' {
  return band.toUpperCase() < 'N' ? 'S' : 'N'
}

function latitudeBandBounds(band: string): [number, number] {
  const index = UTM_BANDS.indexOf(band.toUpperCase())
  const min = -80 + index * 8
  const max = band.toUpperCase() === 'X' ? 84 : min + 8

  return [min, max]
}

function isLatitudeInBand(lat: number, band: string): boolean {
  const [min, max] = latitudeBandBounds(band)

  return lat >= min && (band.toUpperCase() === 'X' ? lat <= max : lat < max)
}

type UtmResult = {
  detectedFormat: 'UTM'
  coordinate: DecimalCoordinate
  utmBandAlternative?: DecimalCoordinate
}

function projectUTM(
  zone: number,
  hemisphere: 'N' | 'S',
  east: number,
  north: number
): DecimalCoordinate | { error: ParseError } {
  try {
    const { lat, lon: lng } = new Utm(zone, hemisphere, east, north).toLatLon()
    if (!isValidCoordinate(lat, lng)) {
      return {
        error: {
          code: 'OUT_OF_RANGE',
          message: 'Converted UTM coordinates out of range'
        }
      }
    }
    return { lat, lng }
  } catch (error) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: `Failed to convert UTM coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }
}

export function parseUTM(input: string): UtmResult | { error: ParseError } {
  const normalized = normalizeInput(input)

  // UPS is the polar half of the UTM output, so UTM reads it too.
  if (isUPS(normalized) || hasUPSAltitude(normalized)) {
    const coordinate = parseUPS(normalized)
    return 'error' in coordinate
      ? coordinate
      : { detectedFormat: 'UTM', coordinate }
  }

  const parts = utmParts(normalized)
  if (parts?.altitude !== undefined) {
    return {
      error: {
        code: 'ALTITUDE_NOT_ALLOWED',
        message:
          'UTM is a 2D grid format and does not accept altitude. Remove the trailing altitude value.'
      }
    }
  }

  if (!parts) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Expected a UTM zone with a hemisphere or band before or after the easting and northing'
      }
    }
  }

  const zoneNum = Number(parts.zone)
  const designator = parts.designator.toUpperCase()
  const east = Number(parts.easting)
  const north = Number(parts.northing)

  // Validate zone
  if (zoneNum < 1 || zoneNum > 60) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `UTM zone must be between 1 and 60. Got: ${zoneNum}`
      }
    }
  }

  // GeoSwap writes hemisphere letters, so retain that reading first.
  const isHemisphere = designator === 'N' || designator === 'S'
  const hemisphere = isHemisphere
    ? designator
    : latitudeBandToHemisphere(designator)
  const coordinate = projectUTM(zoneNum, hemisphere, east, north)
  if ('error' in coordinate) return coordinate

  if (!isHemisphere && !isLatitudeInBand(coordinate.lat, designator)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `UTM latitude band ${designator} does not match converted latitude: ${coordinate.lat}`
      }
    }
  }

  // Band N is already in the northern hemisphere. Only S can yield two
  // locations. Failure of the northern projection never invalidates the south.
  if (designator === 'S') {
    const band = projectUTM(zoneNum, 'N', east, north)
    if (!('error' in band) && isLatitudeInBand(band.lat, 'S')) {
      return { detectedFormat: 'UTM', coordinate, utmBandAlternative: band }
    }
  }
  return { detectedFormat: 'UTM', coordinate }
}
