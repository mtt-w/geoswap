/**
 * Convert decimal degrees to Degrees Minutes Seconds (DMS) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import type { DMSCoordinate, PrecisionOptions } from '../types'

export function toDMS(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): DMSCoordinate {
  const precision = options?.dms ?? 3

  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'

  const absLat = Math.abs(lat)
  const absLng = Math.abs(lng)

  const latDeg = Math.floor(absLat)
  const latMinDecimal = (absLat - latDeg) * 60
  const latMin = Math.floor(latMinDecimal)
  const latSec = (latMinDecimal - latMin) * 60

  const lngDeg = Math.floor(absLng)
  const lngMinDecimal = (absLng - lngDeg) * 60
  const lngMin = Math.floor(lngMinDecimal)
  const lngSec = (lngMinDecimal - lngMin) * 60

  return {
    lat: `${latDeg}° ${latMin}' ${formatNumberPrecision(latSec, precision, options?.padDecimals === true)}" ${latDir}`,
    lng: `${lngDeg}° ${lngMin}' ${formatNumberPrecision(lngSec, precision, options?.padDecimals === true)}" ${lngDir}`
  }
}
