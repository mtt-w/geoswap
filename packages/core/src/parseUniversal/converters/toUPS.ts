/**
 * Convert decimal degrees to UPS (Universal Polar Stereographic) format
 */

import { formatNumberPrecision } from '../../formatNumber'
import type { PrecisionOptions } from '../types'
import { latLngToUps } from '../ups'

export function toUPS(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = options?.utm ?? 2
  const padDecimals = options?.padDecimals === true

  try {
    const { zone, easting, northing } = latLngToUps(lat, lng)

    return `${zone} ${formatNumberPrecision(easting, precision, padDecimals)}mE ${formatNumberPrecision(northing, precision, padDecimals)}mN`
  } catch (error) {
    throw new Error(
      `Failed to convert to UPS: ${error instanceof Error ? error.message : 'Unknown error'}`,
      { cause: error }
    )
  }
}
