/**
 * Convert decimal degrees to ECEF (Earth-Centered, Earth-Fixed) coordinates
 */

import LatLon from 'geodesy/latlon-ellipsoidal-datum.js'

import type { ECEFCoordinate } from '../types'

export function toECEF(
  lat: number,
  lng: number,
  altitude: number = 0
): ECEFCoordinate {
  try {
    const latLon = new LatLon(lat, lng, altitude)
    const cartesian = latLon.toCartesian()

    return {
      x: cartesian.x,
      y: cartesian.y,
      z: cartesian.z
    }
  } catch (error) {
    throw new Error(
      `Failed to convert to ECEF: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
