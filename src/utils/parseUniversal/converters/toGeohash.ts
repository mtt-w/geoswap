/**
 * Convert decimal degrees to Geohash
 */

import type { PrecisionOptions } from '../types'
import * as geohash from 'ngeohash'

export function toGeohash(lat: number, lng: number, options?: PrecisionOptions): string {
  const precision = options?.geohash ?? 10
  
  try {
    return geohash.encode(lat, lng, precision)
  } catch (error) {
    throw new Error(`Failed to convert to Geohash: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
