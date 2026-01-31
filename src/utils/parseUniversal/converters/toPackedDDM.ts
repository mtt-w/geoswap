/**
 * Convert decimal degrees to packed DDM format (DDMM.mmmNDDDMM.mmmW)
 */

import type { PrecisionOptions } from '../types'

const padLeft = (value: number, length: number): string =>
  value.toString().padStart(length, '0')

const formatMinutes = (minutes: number, precision: number): string => {
  const fixed = minutes.toFixed(precision)
  const [intPart, fraction] = fixed.split('.')
  const paddedInt = intPart.padStart(2, '0')
  return fraction ? `${paddedInt}.${fraction}` : paddedInt
}

export function toPackedDDM(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = options?.decimal ?? 3

  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'

  const absLat = Math.abs(lat)
  const absLng = Math.abs(lng)

  const latDeg = Math.floor(absLat)
  const latMin = (absLat - latDeg) * 60
  const lngDeg = Math.floor(absLng)
  const lngMin = (absLng - lngDeg) * 60

  const latDegStr = padLeft(latDeg, 2)
  const lngDegStr = padLeft(lngDeg, 3)
  const latMinStr = formatMinutes(latMin, precision)
  const lngMinStr = formatMinutes(lngMin, precision)

  return `${latDegStr}${latMinStr}${latDir}${lngDegStr}${lngMinStr}${lngDir}`
}
