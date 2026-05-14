/**
 * Convert decimal degrees to Maidenhead locator format
 */

import type { PrecisionOptions } from '../types'

export function toMaidenhead(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const requestedLength =
    typeof options?.maidenhead === 'number' &&
    Number.isFinite(options.maidenhead)
      ? options.maidenhead
      : 10
  const length = Math.min(12, Math.max(4, Math.round(requestedLength / 2) * 2))

  let adjustedLng = lng + 180
  let adjustedLat = lat + 90
  let cellLng = 360
  let cellLat = 180
  let locator = ''

  for (let pairIndex = 0; pairIndex < length / 2; pairIndex += 1) {
    const base = pairIndex === 0 ? 18 : pairIndex % 2 === 1 ? 10 : 24
    cellLng /= base
    cellLat /= base

    const lngIndex = Math.min(base - 1, Math.floor(adjustedLng / cellLng))
    const latIndex = Math.min(base - 1, Math.floor(adjustedLat / cellLat))

    if (pairIndex === 0) {
      locator += String.fromCharCode('A'.charCodeAt(0) + lngIndex)
      locator += String.fromCharCode('A'.charCodeAt(0) + latIndex)
    } else if (pairIndex % 2 === 1) {
      locator += lngIndex.toString()
      locator += latIndex.toString()
    } else {
      locator += String.fromCharCode('a'.charCodeAt(0) + lngIndex)
      locator += String.fromCharCode('a'.charCodeAt(0) + latIndex)
    }

    adjustedLng -= lngIndex * cellLng
    adjustedLat -= latIndex * cellLat
  }

  return locator
}
