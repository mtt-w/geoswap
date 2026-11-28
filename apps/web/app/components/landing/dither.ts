// Ordered-dither (Bayer 4x4) helpers for the footer background.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

// Canvas and WebGL need numeric channels, even when a theme color uses oklch.
export const readThemeRgb = (
  color: string
): [number, number, number] | null => {
  if (!color) return null
  const probe = document.createElement('canvas')
  probe.width = probe.height = 1
  const context = probe.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

// Brightness of the animated wave field at a cell: a slow drifting wave that
// fades in toward the bottom of the canvas. 0..~1.25.
export const waveBrightness = (
  x: number,
  y: number,
  rows: number,
  t: number
) => {
  const wave =
    Math.sin(x * 0.0225 + t + Math.sin(y * 0.03 - t * 0.6) * 1.4) * 0.5 +
    Math.sin(x * 0.0065 - y * 0.015 + t * 0.4) * 0.5
  return (0.5 + 0.5 * wave) * Math.pow(y / rows, 1.6) * 1.25
}

// Extra brightness near the pointer; `radius` and distances are in cells.
export const pointerBoost = (
  dx: number,
  dy: number,
  radius: number,
  strength: number
) => {
  const distance = dx * dx + dy * dy
  const radiusSquared = radius * radius
  if (distance >= radiusSquared) return 0
  const k = 1 - distance / radiusSquared
  return k * k * 0.45 * strength
}

// Whether a cell at brightness `v` (0..1) is lit under the Bayer threshold.
export const isLit = (v: number, x: number, y: number) =>
  v * 16 > bayer[(y & 3) * 4 + (x & 3)] + 0.5
