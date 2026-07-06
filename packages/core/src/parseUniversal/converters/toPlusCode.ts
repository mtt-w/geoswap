/**
 * Convert decimal degrees to Open Location Code (Plus Code).
 */

import { encodeOpenLocationCode } from '../openLocationCode'
import type { PrecisionOptions } from '../types'

const normalizePlusCodePrecision = (precision: number): number => {
  const clamped = Math.min(15, Math.max(2, Math.round(precision)))

  if (clamped < 10 && clamped % 2 === 1) {
    return clamped === 9 ? 10 : clamped + 1
  }

  return clamped
}

export function toPlusCode(
  lat: number,
  lng: number,
  options?: PrecisionOptions
): string {
  const precision = normalizePlusCodePrecision(options?.plusCode ?? 10)

  try {
    return encodeOpenLocationCode(lat, lng, precision)
  } catch (error) {
    throw new Error(
      `Failed to convert to Plus Code: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
