/**
 * Convert decimal degrees to packed DMS format (DDMMSS.sssNDDDMMSS.sssW)
 */

import { formatNumberPrecision } from '../../formatNumber'
import { splitDegreesMinutesSeconds } from '../splitDegrees'
import type { PrecisionOptions } from '../types'

const padLeft = (value: number, length: number): string =>
  value.toString().padStart(length, '0')

const formatSeconds = (
  seconds: number,
  precision: number,
  padDecimals: boolean
): string => {
  const fixed = formatNumberPrecision(seconds, precision, padDecimals)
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

  const latDegStr = padLeft(latDeg, 2)
  const lngDegStr = padLeft(lngDeg, 3)
  const latMinStr = padLeft(latMin, 2)
  const lngMinStr = padLeft(lngMin, 2)
  const latSecStr = formatSeconds(
    latSec,
    precision,
    options?.padDecimals === true
  )
  const lngSecStr = formatSeconds(
    lngSec,
    precision,
    options?.padDecimals === true
  )

  return `${latDegStr}${latMinStr}${latSecStr}${latDir}${lngDegStr}${lngMinStr}${lngSecStr}${lngDir}`
}
