/**
 * Detect coordinate format from input string
 */

import {
  normalizeDecimalCommas,
  normalizeInput,
  removeWhitespace
} from '../normalize'
import { isValidOpenLocationCode } from '../openLocationCode'
import type { CoordinateFormat } from '../types'
import { isPolarMgrs } from '../ups'
import { detectLabeledLatLonFormat } from './parseLabeledLatLon'
import { hasMGRSAltitude } from './parseMGRS'
import { hasUPSAltitude, isUPS } from './parseUPS'
import { hasUTMAltitude } from './parseUTM'

// Degrees, minutes and optional seconds run together, in range for their axis.
const isPackedAngle = (digits: string, direction: string) => {
  const isLat = /[NS]/i.test(direction)
  const match = digits.match(
    isLat ? /^(\d{2})(\d{2})(\d{2})?$/ : /^(\d{2,3})(\d{2})(\d{2})?$/
  )
  if (!match) {
    return false
  }

  const [degrees, minutes, seconds] = match.slice(1).map((n) => Number(n ?? 0))
  return (
    minutes < 60 &&
    seconds < 60 &&
    degrees + minutes / 60 + seconds / 3600 <= (isLat ? 90 : 180)
  )
}

// Packed DDM or DMS in whole minutes or seconds (402646N0795856W). With no
// decimal point, every character is also valid in a geohash.
const isWholePackedLatLon = (value: string) => {
  const trailing = value.match(/^(\d+)([NSEW])(\d+)([NSEW])$/i)
  const leading = value.match(/^([NSEW])(\d+)([NSEW])(\d+)$/i)
  const [digits1, dir1, digits2, dir2] = trailing
    ? trailing.slice(1)
    : leading
      ? [leading[2], leading[1], leading[4], leading[3]]
      : []
  if (!digits1) {
    return false
  }

  const hasOneOfEachAxis = /[NS]/i.test(dir1) !== /[NS]/i.test(dir2)
  const hasMatchingUnits = digits1.length >= 6 === digits2.length >= 6
  return (
    hasOneOfEachAxis &&
    hasMatchingUnits &&
    isPackedAngle(digits1, dir1) &&
    isPackedAngle(digits2, dir2)
  )
}

export function detectFormat(input: string): CoordinateFormat {
  // 0. Labeled lat/lng (`lat: 40.4, lng: -79.9`) - the format of its values.
  // Read before normalization changes its quotes and separators
  const labeledFormat = detectLabeledLatLonFormat(input)
  if (labeledFormat) {
    return labeledFormat
  }

  const pair = normalizeDecimalCommas(input)
  if (pair === null) return 'Unknown'
  const normalized = normalizeInput(pair)
  const noSpace = removeWhitespace(normalized)

  // Check if original input had coordinate separators (commas, spaces, etc.)
  // This helps distinguish "36, 12, 33" (coordinates) from "361233" (geohash)
  const hadSeparators = /[,;\s|/\\_]+/.test(input)

  // 1. GeoJSON - Check for JSON structure with "type":"Point" or Feature<Point>
  // Very specific format, check early
  if (normalized.trim().startsWith('{')) {
    try {
      const json = JSON.parse(normalized)
      // If it's valid JSON with a type field, check if it's Point
      if (json.type) {
        if (json.type === 'Point' && Array.isArray(json.coordinates)) {
          return 'GeoJSON'
        }
        if (
          json.type === 'Feature' &&
          json.geometry &&
          json.geometry.type === 'Point' &&
          Array.isArray(json.geometry.coordinates)
        ) {
          return 'GeoJSON'
        }
        // If it's valid GeoJSON but not a Point, mark it as Unknown
        // so it doesn't accidentally match other coordinate patterns
        return 'Unknown'
      }
    } catch {
      // Not valid JSON, continue
    }
  }

  // 2. WKT - Starts with POINT(
  // Very specific format, check early
  if (normalized.toUpperCase().startsWith('POINT')) {
    return 'WKT'
  }

  // Grid formats with a trailing altitude are still grid inputs; detect them
  // here so the grid parser can report ALTITUDE_NOT_ALLOWED instead of the
  // input falling through to lat/lon parsing or having the altitude digits
  // merged into a compact MGRS reference.
  if (hasUTMAltitude(normalized) || hasUPSAltitude(normalized)) {
    return 'UTM'
  }
  if (hasMGRSAltitude(normalized)) {
    return 'MGRS'
  }

  // 3. UTM - zone number + hemisphere/band + easting + northing
  // Format: 17 N 589138.14 4477813.19 or 31U 452483 5411728
  // Check before DD to avoid false positives
  const utmPattern = /^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d+\.?\d*)\s+(\d+\.?\d*)$/i
  if (utmPattern.test(normalized)) {
    return 'UTM'
  }

  // 3b. UPS - the polar half of the UTM output: zone A, B, Y or Z + easting + northing
  // Format: Z 2426773mE 1530125mN or Z 2426773 1530125
  if (isUPS(normalized)) {
    return 'UTM'
  }

  // 4. MGRS - UTM zone (1-60) + latitude band letter + grid square
  // Format: 17TNE8913847781 or 33T WN 00004 10000
  // Check before DD to avoid false positives
  const mgrsPattern = /^(\d{1,2})([C-X])([A-Z]{2})(\d+)$/i
  if (mgrsPattern.test(noSpace)) {
    return 'MGRS'
  }

  // 4b. Polar MGRS - zone A, B, Y or Z + grid square + digits
  // Format: ZAH0000000000 or Z AH 00000 00000
  if (isPolarMgrs(noSpace)) {
    return 'MGRS'
  }

  // 5. USNG - Formatted MGRS with spaces
  // Format: 17T NE 89138 47781
  // Check before DD to avoid false positives
  const usngPattern = /^(\d{1,2})([C-X])\s+([A-Z]{2})\s+(\d+)\s+(\d+)$/i
  if (usngPattern.test(normalized)) {
    return 'USNG'
  }

  // 6. Maidenhead - 4-14 letter+number alternating pairs
  // Format: FN00aa12bc34de (2 letters, 2 numbers, then alternating letter/number pairs)
  // Check before DD since it has a specific pattern
  const maidenheadPattern =
    /^[A-R]{2}[0-9]{2}([a-x]{2}[0-9]{2}){0,2}([a-x]{2})?$/i
  if (
    noSpace.length >= 4 &&
    noSpace.length <= 14 &&
    noSpace.length % 2 === 0 &&
    maidenheadPattern.test(noSpace)
  ) {
    return 'Maidenhead'
  }

  // 7. GARS - Numeric zone (001-720) + letter band
  // Format: 213LX17 or 213LX
  // Check before DD to avoid false positives
  const garsPattern = /^(\d{3})([A-Z]{2})(\d{1,2})?$/i
  if (garsPattern.test(noSpace)) {
    const match = noSpace.match(garsPattern)
    if (match) {
      const zone = parseInt(match[1])
      if (zone >= 1 && zone <= 720) {
        return 'GARS'
      }
    }
  }

  // 8. GEOREF - 15°×15° cells subdivided
  // Format: PGAM16281221 or PGAM1628
  // Check before DD to avoid false positives
  const georefPattern = /^([A-Z]{4})(\d{4,8})$/i
  if (georefPattern.test(noSpace)) {
    return 'GEOREF'
  }

  // 9. ECEF - Three large numbers (typically > 1,000,000)
  // Check before DD since DD won't have such large numbers
  const ecefPattern = /^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/
  const ecefMatch = normalized.match(ecefPattern)
  if (ecefMatch) {
    const [, x, y, z] = ecefMatch
    const xVal = Math.abs(parseFloat(x))
    const yVal = Math.abs(parseFloat(y))
    const zVal = Math.abs(parseFloat(z))
    // ECEF values are typically > 1 million meters
    if (xVal > 1000000 || yVal > 1000000 || zVal > 1000000) {
      return 'ECEF'
    }
  }

  // 10. Plus Code / Open Location Code - full and short codes contain a + separator
  // Format: 8FVC9G8F+6X, 849VCWC8+Q48, or short codes like 9QCJ+2V
  if (normalized.includes('+') && isValidOpenLocationCode(normalized)) {
    return 'PlusCode'
  }

  // 11. Geohash - 1-15 base32 chars (specific alphabet, no 'a', 'i', 'l', 'o')
  // Check before DD but after other structured formats
  // Be careful: avoid matching simple numeric coordinate pairs like "1222" (which is "12 22")
  const geohashAlphabet = '0123456789bcdefghjkmnpqrstuvwxyz'
  if (noSpace.length >= 1 && noSpace.length <= 15) {
    const isGeohash = noSpace
      .toLowerCase()
      .split('')
      .every((char) => geohashAlphabet.includes(char))
    const hasInvalidChars = /[ailo]/.test(noSpace.toLowerCase())
    const isPurelyNumeric = /^\d+$/.test(noSpace)
    const isShortNumeric = isPurelyNumeric && noSpace.length <= 5
    const hasDirectionLetters = /[NSEW]/i.test(noSpace)

    // Only match as geohash if:
    // 1. Uses valid geohash alphabet
    // 2. Doesn't have invalid chars (a, i, l, o)
    // 3. Either has letters OR (is purely numeric AND didn't have separators)
    // Skip if it's a purely numeric string that originally had separators (likely coordinates)
    if (isGeohash && !hasInvalidChars && !isShortNumeric) {
      // If separators were present and direction letters are present, it's likely lat/lng
      if (hadSeparators && hasDirectionLetters) {
        // Skip geohash, continue to DD detection
      } else if (isPurelyNumeric && hadSeparators) {
        // Skip geohash, continue to DD detection
      } else if (isWholePackedLatLon(noSpace)) {
        // Skip geohash, continue to packed DDM/DMS detection
      } else {
        return 'Geohash'
      }
    }
  }

  // 12. Lat/Lon formats (DD/DDM/DMS) - MOST COMMON, but check last to avoid false positives
  // Look for degree symbols, direction letters (N/S/E/W), or coordinate patterns
  if (
    normalized.includes('°') ||
    /[NSEW]/i.test(normalized) ||
    /[-+]?\d+\.?\d*[,\s]+[-+]?\d+\.?\d*/.test(normalized)
  ) {
    // Packed DDM/DMS formats without separators
    // DDM: DDMM.mmmmN DDDMM.mmmmW (longitude may be 2 or 3 digits for degrees)
    const packedDdmTrailingPattern =
      /^(\d{4,5}(?:\.\d+)?)([NSEW])\s*(\d{4,5}(?:\.\d+)?)([NSEW])(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
    const packedDdmLeadingPattern =
      /^([NSEW])(\d{4,5}(?:\.\d+)?)[\s]*([NSEW])(\d{4,5}(?:\.\d+)?)(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
    const ddmTrailingMatch = normalized.match(packedDdmTrailingPattern)
    if (ddmTrailingMatch) {
      const [, , dir1, , dir2] = ddmTrailingMatch
      const isLat1 = /[NS]/i.test(dir1)
      const isLat2 = /[NS]/i.test(dir2)
      if (isLat1 !== isLat2) {
        return 'DDM_PACKED'
      }
    }
    const ddmLeadingMatch = normalized.match(packedDdmLeadingPattern)
    if (ddmLeadingMatch) {
      const [, dir1, , dir2] = ddmLeadingMatch
      const isLat1 = /[NS]/i.test(dir1)
      const isLat2 = /[NS]/i.test(dir2)
      if (isLat1 !== isLat2) {
        return 'DDM_PACKED'
      }
    }

    // DMS: DDMMSS.sssN DDDMMSS.sssW (longitude may be 2 or 3 digits for degrees)
    const packedDmsTrailingPattern =
      /^(\d{6,8}(?:\.\d+)?)([NSEW])\s*(\d{6,8}(?:\.\d+)?)([NSEW])(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
    const packedDmsLeadingPattern =
      /^([NSEW])(\d{6,8}(?:\.\d+)?)[\s]*([NSEW])(\d{6,8}(?:\.\d+)?)(?:\s+([+-]?\d+\.?\d*)(?:\s*m)?)?$/i
    const dmsTrailingMatch = normalized.match(packedDmsTrailingPattern)
    if (dmsTrailingMatch) {
      const [, , dir1, , dir2] = dmsTrailingMatch
      const isLat1 = /[NS]/i.test(dir1)
      const isLat2 = /[NS]/i.test(dir2)
      if (isLat1 !== isLat2) {
        return 'DMS_PACKED'
      }
    }
    const dmsLeadingMatch = normalized.match(packedDmsLeadingPattern)
    if (dmsLeadingMatch) {
      const [, dir1, , dir2] = dmsLeadingMatch
      const isLat1 = /[NS]/i.test(dir1)
      const isLat2 = /[NS]/i.test(dir2)
      if (isLat1 !== isLat2) {
        return 'DMS_PACKED'
      }
    }

    // Further distinguish between DD, DDM, DMS
    // Check for DMS: Has both ' and " or has 3 space-separated numbers per coordinate or packed format
    if (
      (normalized.includes("'") && normalized.includes('"')) ||
      /\d+[°\s]+\d+[′'\s]+\d+(?:\.\d+)?[″"\s]*[NSEW]/i.test(normalized) ||
      /\d+\s+\d+\s+\d+\.?\d*\s*[NSEW]/i.test(normalized) ||
      /\d{6,7}([NS])\s+\d{7,8}([EW])/i.test(normalized)
    ) {
      // Packed DMS: 402646N 0795856W
      return 'DMS'
    }
    // Check for DDM: Has ' symbol or has 2 numbers with decimal in second number per coordinate
    else if (
      normalized.includes("'") ||
      /\d+[°\s]+\d+\.\d+\s*[NSEW]/i.test(normalized)
    ) {
      return 'DDM'
    }
    // Check for plain numeric DMS/DDM without direction letters
    const numericTokens = normalized.match(/[+-]?\d+\.?\d*/g)
    if (numericTokens) {
      if (numericTokens.length === 6 || numericTokens.length === 7) {
        return 'DMS'
      }
      if (numericTokens.length === 4 || numericTokens.length === 5) {
        return 'DDM'
      }
    }
    // Otherwise it's DD
    return 'DD'
  }

  return 'Unknown'
}
