/**
 * Convert decimal degrees to Degrees Decimal Minutes (DDM) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import { splitDegreesMinutes } from '../splitDegrees'
import type { DDMCoordinate, PrecisionOptions } from '../types'

export function toDDM(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): DDMCoordinate {
  const precision = options?.ddm ?? 3
  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'

  const { degrees: latDeg, minutes: latMin } = splitDegreesMinutes(
    Math.abs(lat),
    precision
  )
  const { degrees: lngDeg, minutes: lngMin } = splitDegreesMinutes(
    Math.abs(lng),
    precision
  )

  return {
    lat: `${latDeg}° ${formatNumberPrecision(latMin, precision, options?.padDecimals === true)}' ${latDir}`,
    lng: `${lngDeg}° ${formatNumberPrecision(lngMin, precision, options?.padDecimals === true)}' ${lngDir}`
  }
}
