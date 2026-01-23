/**
 * Convert decimal degrees to MGRS format
 */

import { LatLon } from 'geodesy/mgrs.js'

export function toMGRS(lat: number, lng: number): string {
  try {
    const latLon = new LatLon(lat, lng)
    const utm = latLon.toUtm()
    const mgrs = utm.toMgrs()

    // Return compact format (no spaces)
    return mgrs.toString()
  } catch (error) {
    throw new Error(
      `Failed to convert to MGRS: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
