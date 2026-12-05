/**
 * Convert decimal degrees to Degrees Minutes Seconds (DMS) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import { splitDegreesMinutesSeconds } from '../splitDegrees'
import type { DMSCoordinate, PrecisionOptions } from '../types'

export function toDMS(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): DMSCoordinate {
  const precision = options?.dms ?? 3

  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'

  const {
    degrees: latDeg,
    minutes: latMin,
    seconds: latSec
  } = splitDegreesMinutesSeconds(Math.abs(lat), precision)
  const {
    degrees: lngDeg,
    minutes: lngMin,
    seconds: lngSec
  } = splitDegreesMinutesSeconds(Math.abs(lng), precision)

  return {
    lat: `${latDeg}° ${latMin}' ${formatNumberPrecision(latSec, precision, options?.padDecimals === true)}" ${latDir}`,
    lng: `${lngDeg}° ${lngMin}' ${formatNumberPrecision(lngSec, precision, options?.padDecimals === true)}" ${lngDir}`
  }
}
