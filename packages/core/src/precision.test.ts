import { describe, expect, it } from 'vitest'

import { basicPrecisionLevels, basicPrecisionPresets } from './precision'

describe('basic precision presets', () => {
  it('exposes the low, medium, and high levels in increasing detail', () => {
    expect(basicPrecisionLevels).toEqual(['low', 'medium', 'high'])
    expect(basicPrecisionPresets.low.decimal).toBe(3)
    expect(basicPrecisionPresets.medium.decimal).toBe(5)
    expect(basicPrecisionPresets.high.decimal).toBe(7)
  })

  it('keeps every preset complete for parser and display formatting', () => {
    const keys = [
      'decimal',
      'dms',
      'ddm',
      'utm',
      'mgrs',
      'maidenhead',
      'geohash',
      'plusCode',
      'ecef',
      'projected'
    ]

    for (const precision of basicPrecisionLevels) {
      expect(Object.keys(basicPrecisionPresets[precision]).sort()).toEqual(
        [...keys].sort()
      )
    }
  })
})
