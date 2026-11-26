/**
 * Convert decimal degrees to MGRS format
 */

import { Utm as MgrsUtm } from 'geodesy/mgrs.js'
import { LatLon } from 'geodesy/utm.js'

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

    // geodesy/mgrs re-wraps the valid UTM result with a northing guard which
    // incorrectly rejects some coordinates just below the 84°N UTM limit.
    // Disable that redundant guard after LatLon.toUtm() has validated the
    // latitude and calculated the UTM coordinate.
    const mgrsUtm = Reflect.construct(MgrsUtm, [
      utm.zone,
      utm.hemisphere,
      utm.easting,
      utm.northing,
      utm.datum,
      utm.convergence,
      utm.scale,
      false
    ]) as MgrsUtm
    const mgrs = mgrsUtm.toMgrs()

    // Return compact format (no spaces)
    return mgrs.toString(precision)
  } catch (error) {
    throw new Error(
      `Failed to convert to MGRS: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
