/**
 * Convert decimal degrees to UTM format
 */

import { LatLon } from 'geodesy/utm.js'

import type { PrecisionOptions } from '../types'

export function toUTM(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = options?.utm ?? 2

  try {
    const latLon = new LatLon(lat, lng)
    const utm = latLon.toUtm()

    const easting = utm.easting.toFixed(precision)
    const northing = utm.northing.toFixed(precision)

    return `${utm.zone}${utm.hemisphere} ${easting} ${northing}`
  } catch (error) {
    throw new Error(
      `Failed to convert to UTM: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
