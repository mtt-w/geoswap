/**
 * Convert decimal degrees to MGRS format
 */

import { LatLon } from 'geodesy/mgrs.js'

import type { PrecisionOptions } from '../types'

const mgrsPrecisions = [2, 4, 6, 8, 10] as const
type MgrsPrecision = (typeof mgrsPrecisions)[number]

export function toMGRS(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = mgrsPrecisions.includes(options?.mgrs as MgrsPrecision)
    ? (options?.mgrs as MgrsPrecision)
    : 10

  try {
    const latLon = new LatLon(lat, lng)
    const utm = latLon.toUtm()
    const mgrs = utm.toMgrs()

    // Return compact format (no spaces)
    return mgrs.toString(precision)
  } catch (error) {
    throw new Error(
      `Failed to convert to MGRS: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
