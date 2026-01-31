/**
 * Parse Degrees Decimal Minutes (DDM) format
 * Supports: 40° 26.767' N, 79° 58.933' W | 40 26.767 N 79 58.933 W | N40 26.767 W79 58.933
 */

import {
  getDegreePattern,
  getMinutePattern,
  isValidCoordinate,
  normalizeInput
} from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

export function parseDDM(
  input: string
): DecimalCoordinate | { error: ParseError } {
  const normalized = normalizeInput(input)

  const degreePattern = getDegreePattern()
  const minutePattern = getMinutePattern()

  // Pattern for DDM: degrees, decimal minutes with optional direction
  // More flexible pattern that accepts either lat,lng or lng,lat order
  // Matches: degrees minutes with direction letters (N/S/E/W)
  const pattern = new RegExp(
    `^([NSEW])?\\s*${degreePattern}?\\s*([+-]?\\d+)\\s*${degreePattern}*\\s+(\\d+\\.?\\d*)\\s*${minutePattern}?\\s*([NSEW])?\\s*[,\\s]+\\s*([NSEW])?\\s*${degreePattern}?\\s*([+-]?\\d+)\\s*${degreePattern}*\\s+(\\d+\\.?\\d*)\\s*${minutePattern}?\\s*([NSEW])?(?:\\s+([+-]?\\d+\\.?\\d*)(?:\\s*m)?)?$`,
    'i'
  )

  const match = normalized.match(pattern)

  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Could not parse as Degrees Decimal Minutes format'
      }
    }
  }

  const [, dir1a, deg1, min1, dir1b, dir2a, deg2, min2, dir2b, altVal] = match

  // Convert DDM to DD for both coordinates
  const deg1Val = parseFloat(deg1)
  const deg2Val = parseFloat(deg2)
  const coord1Base = Math.abs(deg1Val) + parseFloat(min1) / 60
  const coord2Base = Math.abs(deg2Val) + parseFloat(min2) / 60

  const coord1 = deg1Val < 0 ? -coord1Base : coord1Base
  const coord2 = deg2Val < 0 ? -coord2Base : coord2Base

  // Determine which is lat and which is lng based on direction letters
  let dir1Start: string | undefined = dir1a
  let dir1End: string | undefined = dir1b
  let dir2Start: string | undefined = dir2a
  let dir2End: string | undefined = dir2b

  if (
    dir1Start &&
    dir1End &&
    !dir2Start &&
    /[NS]/i.test(dir1Start) &&
    /[EW]/i.test(dir1End)
  ) {
    dir2Start = dir1End
    dir1End = undefined
  }

  const direction1 = (dir1Start || dir1End)?.toUpperCase()
  const direction2 = (dir2Start || dir2End)?.toUpperCase()
  const altitude = altVal ? parseFloat(altVal) : undefined

  let lat: number
  let lng: number

  const coord1Final =
    direction1 === 'N'
      ? coord1Base
      : direction1 === 'S'
        ? -coord1Base
        : direction1 === 'E'
          ? coord1Base
          : direction1 === 'W'
            ? -coord1Base
            : coord1
  const coord2Final =
    direction2 === 'N'
      ? coord2Base
      : direction2 === 'S'
        ? -coord2Base
        : direction2 === 'E'
          ? coord2Base
          : direction2 === 'W'
            ? -coord2Base
            : coord2

  // Figure out which coordinate is which based on direction letters
  if (direction1 === 'N' || direction1 === 'S') {
    // First coordinate is latitude
    lat = coord1Final
    lng = coord2Final
  } else if (direction1 === 'E' || direction1 === 'W') {
    // First coordinate is longitude, second is latitude
    lng = coord1Final
    lat = coord2Final
  } else if (direction2 === 'N' || direction2 === 'S') {
    // Second coordinate is latitude
    lat = coord2Final
    lng = coord1Final
  } else if (direction2 === 'E' || direction2 === 'W') {
    // Second coordinate is longitude
    lng = coord2Final
    lat = coord1Final
  } else {
    // No direction letters found, assume lat,lng order but allow swap if invalid
    lat = coord1Final
    lng = coord2Final

    if (!isValidCoordinate(lat, lng) && isValidCoordinate(lng, lat)) {
      ;[lat, lng] = [lng, lat]
    }
  }

  // Validate ranges
  if (!isValidCoordinate(lat, lng)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
      }
    }
  }

  return { lat, lng, altitude }
}
