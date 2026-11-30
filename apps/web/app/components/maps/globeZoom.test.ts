import { describe, expect, it } from 'vitest'

import { globeFillZoom } from './globeZoom'

describe('globeFillZoom', () => {
  it('doubles the globe for each zoom level', () => {
    expect(globeFillZoom(163, 1)).toBe(0)
    expect(globeFillZoom(326, 1)).toBe(1)
  })

  it('overfills the map by default', () => {
    expect(globeFillZoom(400)).toBeGreaterThan(globeFillZoom(400, 1))
  })
})
