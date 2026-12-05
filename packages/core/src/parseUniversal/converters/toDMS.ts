/**
 * Convert decimal degrees to Degrees Minutes Seconds (DMS) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import type { DMSCoordinate, PrecisionOptions } from '../types'
import { toDegreesMinutesSeconds } from './sexagesimal'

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
  } = toDegreesMinutesSeconds(Math.abs(lat), precision)
  const {
    degrees: lngDeg,
    minutes: lngMin,
    seconds: lngSec
  } = toDegreesMinutesSeconds(Math.abs(lng), precision)

  return {
    lat: `${latDeg}° ${latMin}' ${formatNumberPrecision(latSec, precision, options?.padDecimals === true)}" ${latDir}`,
    lng: `${lngDeg}° ${lngMin}' ${formatNumberPrecision(lngSec, precision, options?.padDecimals === true)}" ${lngDir}`
  }
}
