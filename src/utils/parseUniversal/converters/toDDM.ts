/**
 * Convert decimal degrees to Degrees Decimal Minutes (DDM) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import type { DDMCoordinate, PrecisionOptions } from '../types'

export function toDDM(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): DDMCoordinate {
  const precision = options?.ddm ?? 3
  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'

  const absLat = Math.abs(lat)
  const absLng = Math.abs(lng)

  const latDeg = Math.floor(absLat)
  const latMin = (absLat - latDeg) * 60

  const lngDeg = Math.floor(absLng)
  const lngMin = (absLng - lngDeg) * 60

  return {
    lat: `${latDeg}° ${formatNumberPrecision(latMin, precision, options?.padDecimals === true)}' ${latDir}`,
    lng: `${lngDeg}° ${formatNumberPrecision(lngMin, precision, options?.padDecimals === true)}' ${lngDir}`
  }
}
