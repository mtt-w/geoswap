import {
  isLit,
  pointerBoost,
  waveBrightness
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

  it('boosts only inside the pointer radius and peaks at its centre', () => {
    expect(pointerBoost(100, 0, 10, 1)).toBe(0)
    expect(pointerBoost(0, 0, 10, 1)).toBeGreaterThan(pointerBoost(5, 0, 10, 1))
    expect(pointerBoost(0, 0, 10, 0)).toBe(0)
  })
})
