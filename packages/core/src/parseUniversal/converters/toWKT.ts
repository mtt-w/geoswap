/**
 * Convert decimal degrees to WKT Point
 */

export function toWKT(lat: number, lng: number, altitude?: number): string {
  if (altitude !== undefined) {
    return `POINT Z (${lng} ${lat} ${altitude})`
  }
  return `POINT (${lng} ${lat})`
}
