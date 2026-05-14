/**
 * Convert decimal degrees to GARS format
 */

import { GarsPrecision, llToGars } from 'gars-utils'

export function toGARS(lat: number, lng: number): string {
  try {
    // Convert to GARS with 5-minute precision (full precision)
    return llToGars({ lat, lng }, GarsPrecision.FiveMinutes)
  } catch (error) {
    throw new Error(
      `Failed to convert to GARS: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
