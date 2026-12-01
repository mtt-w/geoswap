/**
 * Convert decimal degrees to UTM format
 */

import { LatLon } from 'geodesy/utm.js'

import { formatNumberPrecision } from '../../formatNumber'
import type { PrecisionOptions } from '../types'

export function toUTM(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = options?.utm ?? 2

  try {
    // 180°E is also 180°W. geodesy puts 180 in zone 61, which does not
    // exist, so convert it as -180 (zone 1), as geodesy does for -180.
    const latLon = new LatLon(lat, lng === 180 ? -180 : lng)
    const utm = latLon.toUtm()

    const easting = formatNumberPrecision(
      utm.easting,
      precision,
      options?.padDecimals === true
    )
    const northing = formatNumberPrecision(
      utm.northing,
      precision,
      options?.padDecimals === true
    )

    return `${utm.zone}${utm.hemisphere} ${easting} ${northing}`
  } catch (error) {
    throw new Error(
      `Failed to convert to UTM: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
