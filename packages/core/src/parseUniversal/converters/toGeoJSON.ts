/**
 * Convert decimal degrees to GeoJSON Point Feature
 */

import type { GeoJSONPointFeature, GeoJSONPointGeometry } from '../types'

export function toGeoJSON(
  lat: number,
  lng: number,
  altitude?: number
): GeoJSONPointFeature {
  const coordinates: GeoJSONPointGeometry['coordinates'] =
    altitude !== undefined ? [lng, lat, altitude] : [lng, lat]

  return {
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates
    },
    properties: {
      source: 'https://geoswap.io'
    }
  }
}
