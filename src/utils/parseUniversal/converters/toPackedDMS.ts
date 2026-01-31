/**
 * Convert decimal degrees to packed DMS format (DDMMSS.sssNDDDMMSS.sssW)
 */

import type { PrecisionOptions } from '../types'

const padLeft = (value: number, length: number): string =>
  value.toString().padStart(length, '0')

const formatSeconds = (seconds: number, precision: number): string => {
  const fixed = seconds.toFixed(precision)
  const [intPart, fraction] = fixed.split('.')
  const paddedInt = intPart.padStart(2, '0')
  return fraction ? `${paddedInt}.${fraction}` : paddedInt
}

export function toPackedDMS(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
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

  const latDegStr = padLeft(latDeg, 2)
  const lngDegStr = padLeft(lngDeg, 3)
  const latMinStr = padLeft(latMin, 2)
  const lngMinStr = padLeft(lngMin, 2)
  const latSecStr = formatSeconds(latSec, precision)
  const lngSecStr = formatSeconds(lngSec, precision)

  return `${latDegStr}${latMinStr}${latSecStr}${latDir}${lngDegStr}${lngMinStr}${lngSecStr}${lngDir}`
}
