/**
 * Convert decimal degrees to GARS format
 */

import { GARS } from '@ngageoint/gars-js'
import { Point } from '@ngageoint/grid-js'

export function toGARS(lat: number, lng: number): string {
  try {
    const point = Point.point(lng, lat)
    const gars = GARS.from(point)
    
    // Return with full precision (including quadrant and keypad)
    return gars.toString()
  } catch (error) {
    throw new Error(`Failed to convert to GARS: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
