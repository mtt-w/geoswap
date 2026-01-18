/**
 * Convert decimal degrees to Maidenhead locator format
 */

import type { PrecisionOptions } from '../types'

export function toMaidenhead(lat: number, lng: number, options?: PrecisionOptions): string {
  const length = options?.maidenhead ?? 10
  
  // Adjust coordinates to start from 0,0 at SW corner
  let adjustedLng = lng + 180
  let adjustedLat = lat + 90
  
  let locator = ''
  
  // Field (first 2 letters): 20° longitude × 10° latitude
  const field1 = Math.floor(adjustedLng / 20)
  const field2 = Math.floor(adjustedLat / 10)
  locator += String.fromCharCode('A'.charCodeAt(0) + field1)
  locator += String.fromCharCode('A'.charCodeAt(0) + field2)
  adjustedLng -= field1 * 20
  adjustedLat -= field2 * 10
  
  // Square (next 2 numbers): 2° longitude × 1° latitude
  const square1 = Math.floor(adjustedLng / 2)
  const square2 = Math.floor(adjustedLat / 1)
  locator += square1.toString()
  locator += square2.toString()
  adjustedLng -= square1 * 2
  adjustedLat -= square2 * 1
  
  if (length >= 6) {
    // Subsquare (next 2 letters): 5' longitude × 2.5' latitude
    const subsquare1 = Math.floor(adjustedLng / (2 / 24))
    const subsquare2 = Math.floor(adjustedLat / (1 / 24))
    locator += String.fromCharCode('a'.charCodeAt(0) + subsquare1)
    locator += String.fromCharCode('a'.charCodeAt(0) + subsquare2)
    adjustedLng -= subsquare1 * (2 / 24)
    adjustedLat -= subsquare2 * (1 / 24)
  }
  
  if (length >= 8) {
    // Extended square (next 2 numbers): 30" longitude × 15" latitude
    const ext1 = Math.floor(adjustedLng / (2 / 24 / 10))
    const ext2 = Math.floor(adjustedLat / (1 / 24 / 10))
    locator += ext1.toString()
    locator += ext2.toString()
    adjustedLng -= ext1 * (2 / 24 / 10)
    adjustedLat -= ext2 * (1 / 24 / 10)
  }
  
  if (length >= 10) {
    // Extended subsquare (next 2 letters): 1.25" longitude × 0.625" latitude
    const extsub1 = Math.floor(adjustedLng / (2 / 24 / 10 / 24))
    const extsub2 = Math.floor(adjustedLat / (1 / 24 / 10 / 24))
    locator += String.fromCharCode('a'.charCodeAt(0) + extsub1)
    locator += String.fromCharCode('a'.charCodeAt(0) + extsub2)
  }
  
  return locator
}
