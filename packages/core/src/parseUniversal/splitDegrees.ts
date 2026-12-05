/**
 * Split decimal degrees into degrees, minutes and seconds for display.
 *
 * The value is rounded to the display precision before it is split, so a
 * value just short of a whole minute or degree carries over (10° 0') instead
 * of showing 60 (9° 60').
 */

export function splitDegreesMinutes(
  absDegrees: number,
  precision: number
): { degrees: number; minutes: number } {
  const scale = 10 ** precision
  const units = Math.round(absDegrees * 60 * scale)
  const degrees = Math.floor(units / (60 * scale))

  return { degrees, minutes: (units - degrees * 60 * scale) / scale }
}

export function splitDegreesMinutesSeconds(
  absDegrees: number,
  precision: number
): { degrees: number; minutes: number; seconds: number } {
  const scale = 10 ** precision
  const units = Math.round(absDegrees * 3600 * scale)
  const degrees = Math.floor(units / (3600 * scale))
  const remainder = units - degrees * 3600 * scale
  const minutes = Math.floor(remainder / (60 * scale))

  return {
    degrees,
    minutes,
    seconds: (remainder - minutes * 60 * scale) / scale
  }
}
