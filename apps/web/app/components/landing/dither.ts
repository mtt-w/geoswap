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

// The same field as waveBrightness, split so no trig runs per cell. Each sine
// of (column term ± row term) expands by the angle-addition identity, so the
// column sines are computed once per width and the row sines once per frame.
export type WaveColumns = ReturnType<typeof waveColumns>
export type WaveRows = ReturnType<typeof waveRows>

export const waveColumns = (cols: number) => {
  const sin1 = new Float32Array(cols)
  const cos1 = new Float32Array(cols)
  const sin2 = new Float32Array(cols)
  const cos2 = new Float32Array(cols)
  for (let x = 0; x < cols; x++) {
    sin1[x] = Math.sin(x * 0.0225)
    cos1[x] = Math.cos(x * 0.0225)
    sin2[x] = Math.sin(x * 0.0065)
    cos2[x] = Math.cos(x * 0.0065)
  }
  return { sin1, cos1, sin2, cos2 }
}

// Below this share of the height the fade lights no cell:
// fade * 16 <= 0.5 where fade = share ** 1.6 * 1.25.
const unlitShare = Math.pow(1 / 40, 1 / 1.6)

// Row terms for one frame. With densest 'top' the field is flipped so it
// fades in toward the top edge instead of the bottom. The faded edge is left
// dark for ~10% of the height; edgeGap (in rows) sets that dark band to a fixed
// size instead, so a tall backdrop can match a short one.
export const waveRows = (
  rows: number,
  t: number,
  densest: 'top' | 'bottom',
  edgeGap?: number
) => {
  const extra =
    edgeGap === undefined
      ? 0
      : Math.max(0, (unlitShare * rows - edgeGap) / (1 - unlitShare))
  const sin1 = new Float32Array(rows)
  const cos1 = new Float32Array(rows)
  const sin2 = new Float32Array(rows)
  const cos2 = new Float32Array(rows)
  const fade = new Float32Array(rows)
  for (let y = 0; y < rows; y++) {
    const fieldY = (densest === 'bottom' ? y : rows - 1 - y) + extra
    const phase = t + Math.sin(fieldY * 0.03 - t * 0.6) * 1.4
    const drift = fieldY * 0.015 - t * 0.4
    sin1[y] = Math.sin(phase)
    cos1[y] = Math.cos(phase)
    sin2[y] = Math.sin(drift)
    cos2[y] = Math.cos(drift)
    fade[y] = Math.pow(fieldY / (rows + extra), 1.6) * 1.25
  }
  return { sin1, cos1, sin2, cos2, fade }
}

export const waveCell = (
  columns: WaveColumns,
  rows: WaveRows,
  x: number,
  y: number
) =>
  (0.5 +
    0.25 *
      (columns.sin1[x] * rows.cos1[y] +
        columns.cos1[x] * rows.sin1[y] +
        columns.sin2[x] * rows.cos2[y] -
        columns.cos2[x] * rows.sin2[y])) *
  rows.fade[y]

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

// Pointer glow that lingers: each frame stamps the glow into a per-cell heat
// buffer, and the heat cools by a fixed amount per ms. The faint rim cools out
// first, so the trail behind the cursor tapers like a tail. The bounds track
// the warm region so cooling and drawing skip the rest of the canvas.
export type HeatTrail = ReturnType<typeof createHeatTrail>

export const createHeatTrail = (cols: number, rows: number) => ({
  cols,
  rows,
  heat: new Float32Array(cols * rows),
  minX: Number.MAX_SAFE_INTEGER,
  maxX: -1,
  minY: Number.MAX_SAFE_INTEGER,
  maxY: -1
})

export const stampHeat = (
  trail: HeatTrail,
  cx: number,
  cy: number,
  radius: number,
  strength: number
) => {
  const { cols, rows, heat } = trail
  const x0 = Math.max(0, Math.floor(cx - radius))
  const x1 = Math.min(cols - 1, Math.ceil(cx + radius))
  const y0 = Math.max(0, Math.floor(cy - radius))
  const y1 = Math.min(rows - 1, Math.ceil(cy + radius))
  if (x0 > x1 || y0 > y1) return
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const boost = pointerBoost(x - cx, y - cy, radius, strength)
      const i = y * cols + x
      if (boost > heat[i]) heat[i] = boost
    }
  }
  trail.minX = Math.min(trail.minX, x0)
  trail.maxX = Math.max(trail.maxX, x1)
  trail.minY = Math.min(trail.minY, y0)
  trail.maxY = Math.max(trail.maxY, y1)
}

export const coolHeat = (trail: HeatTrail, amount: number) => {
  const { cols, heat } = trail
  let warm = false
  for (let y = trail.minY; y <= trail.maxY; y++) {
    for (let x = trail.minX; x <= trail.maxX; x++) {
      const i = y * cols + x
      if (heat[i] > 0) {
        heat[i] = Math.max(0, heat[i] - amount)
        if (heat[i] > 0) warm = true
      }
    }
  }
  if (!warm) {
    trail.minX = trail.minY = Number.MAX_SAFE_INTEGER
    trail.maxX = trail.maxY = -1
  }
}

// Whether a cell at brightness `v` (0..1) is lit under the Bayer threshold.
export const isLit = (v: number, x: number, y: number) =>
  v * 16 > bayer[(y & 3) * 4 + (x & 3)] + 0.5
