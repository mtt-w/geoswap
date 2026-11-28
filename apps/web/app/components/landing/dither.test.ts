import {
  coolHeat,
  createHeatTrail,
  isLit,
  pointerBoost,
  stampHeat,
  waveBrightness,
  waveCell,
  waveColumns,
  waveRows
} from '@/components/landing/dither'
import { describe, expect, it } from 'vitest'

describe('dither', () => {
  it('lights no cell at zero brightness and every cell at full brightness', () => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        expect(isLit(0, x, y)).toBe(false)
        expect(isLit(1, x, y)).toBe(true)
      }
    }
  })

  it('lights a proportional share of a 4x4 tile at mid brightness', () => {
    let lit = 0
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) if (isLit(0.5, x, y)) lit++
    }
    expect(lit).toBe(8)
  })

  it('fades the wave field out at the top edge', () => {
    expect(waveBrightness(10, 0, 100, 0)).toBe(0)
    expect(waveBrightness(10, 99, 100, 0)).toBeGreaterThan(0)
  })

  it('splits the wave field into row and column terms without changing it', () => {
    const cols = 300
    const rows = 120
    const columns = waveColumns(cols)
    for (const t of [0, 1.7, 42]) {
      const bottom = waveRows(rows, t, 'bottom')
      const top = waveRows(rows, t, 'top')
      for (const [x, y] of [
        [0, 0],
        [17, 63],
        [299, 119],
        [150, 5]
      ]) {
        expect(waveCell(columns, bottom, x, y)).toBeCloseTo(
          waveBrightness(x, y, rows, t),
          5
        )
        expect(waveCell(columns, top, x, y)).toBeCloseTo(
          waveBrightness(x, rows - 1 - y, rows, t),
          5
        )
      }
    }
  })

  it('leaves a dark band of exactly edgeGap rows at the faded edge', () => {
    const lit = (fade: number) => fade * 16 > 0.5
    // Tall enough that the natural ~10% band is wider than the gap.
    for (const rows of [500, 800]) {
      const { fade } = waveRows(rows, 0, 'top', 36)
      // Row rows-1 is the faded edge; rows-36 is the band's last dark row.
      expect(lit(fade[rows - 36])).toBe(false)
      expect(lit(fade[rows - 38])).toBe(true)
    }
  })

  it('boosts only inside the pointer radius and peaks at its centre', () => {
    expect(pointerBoost(100, 0, 10, 1)).toBe(0)
    expect(pointerBoost(0, 0, 10, 1)).toBeGreaterThan(pointerBoost(5, 0, 10, 1))
    expect(pointerBoost(0, 0, 10, 0)).toBe(0)
  })
})

describe('heat trail', () => {
  it('keeps the glow after the pointer moves on, then cools it away', () => {
    const trail = createHeatTrail(100, 100)
    stampHeat(trail, 20, 20, 10, 1)
    stampHeat(trail, 60, 20, 10, 1)
    const tail = 20 * 100 + 20
    const head = 20 * 100 + 60
    expect(trail.heat[tail]).toBeCloseTo(0.45)
    coolHeat(trail, 0.2)
    expect(trail.heat[tail]).toBeCloseTo(0.25)
    expect(trail.heat[head]).toBeCloseTo(0.25)
    coolHeat(trail, 0.3)
    expect(trail.heat[tail]).toBe(0)
    expect(trail.maxY).toBe(-1)
  })

  it('cools the faint rim out before the centre, so the tail tapers', () => {
    const trail = createHeatTrail(100, 100)
    stampHeat(trail, 50, 50, 10, 1)
    coolHeat(trail, 0.2)
    expect(trail.heat[50 * 100 + 50]).toBeGreaterThan(0)
    expect(trail.heat[50 * 100 + 57]).toBe(0)
  })

  it('never lets a weaker stamp dim a warmer cell', () => {
    const trail = createHeatTrail(10, 10)
    stampHeat(trail, 5, 5, 4, 1)
    stampHeat(trail, 5, 5, 4, 0.2)
    expect(trail.heat[55]).toBeCloseTo(0.45)
  })
})
