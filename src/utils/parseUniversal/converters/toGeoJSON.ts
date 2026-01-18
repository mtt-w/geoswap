/**
 * Convert decimal degrees to GeoJSON Point
 */

import type { GeoJSONPoint } from '../types'

export function toGeoJSON(lat: number, lng: number, altitude?: number): GeoJSONPoint {
  const coordinates: [number, number] | [number, number, number] = altitude !== undefined
    ? [lng, lat, altitude]
    : [lng, lat]
  
  return {
    type: 'Point',
    coordinates
  }
}
