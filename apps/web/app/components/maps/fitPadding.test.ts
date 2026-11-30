import { describe, expect, it } from 'vitest'

import { paddingWithinMap } from './fitPadding'

describe('paddingWithinMap', () => {
  const padding = { top: 72, right: 166, bottom: 72, left: 410 }

  it('leaves padding that fits the map as it is', () => {
    expect(paddingWithinMap(padding, 1100, 700)).toEqual(padding)
  })

  it('scales padding down to leave room in a map squeezed mid-resize', () => {
    // 576px of side padding in a 400px map: scaled to leave 40px for the fit.
    const fitted = paddingWithinMap(padding, 400, 700)

    expect(fitted.left + fitted.right).toBeLessThanOrEqual(400 - 40)
    expect(fitted.left / fitted.right).toBeCloseTo(410 / 166, 1)
    expect(fitted.top).toBe(72)
  })

  it('leaves no padding in a map too small to hold any', () => {
    expect(paddingWithinMap(padding, 30, 30)).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0
    })
  })
})
