import { describe, expect, it } from 'vitest'

import { parseUniversal } from './index'

describe('Grid reference points', () => {
  it.each([
    // 391JL41 spans 11°10′ to 11°15′ N and 15°15′ to 15°20′ E.
    ['391JL41', 11 + 12.5 / 60, 15 + 17.5 / 60],
    ['JJ00', 0.5, 1],
    ['JJ00aa', 1 / 48, 1 / 24],
    ['s0', 2.8125, 5.625],
    ['6FG22222+22', 0.0000625, 0.0000625],
    ['NGAA0000', 0.5 / 60, 0.5 / 60]
  ] as const)('decodes %s at the cell center', (input, lat, lng) => {
    expect(parseUniversal(input, { decimal: 12 })).toMatchObject({
      decimal: { lat: expect.closeTo(lat, 10), lng: expect.closeTo(lng, 10) }
    })
  })

  it.each(['NGAA000000', 'NGAA00000000'])(
    'decodes %s at the southwest corner',
    (input) => {
      expect(parseUniversal(input)).toMatchObject({
        decimal: { lat: 0, lng: 0 }
      })
    }
  )

  // The projected lower-left corners are (500000, 0) on the central
  // meridian of zone 31 and (2000000, 2000000) at the North Pole.
  it.each([
    ['MGRS', '31NEA0000', 0, 3],
    ['USNG', '31N EA 00 00', 0, 3],
    ['MGRS', 'ZAH0000', 90, 0],
    ['USNG', 'Z AH 00 00', 90, 0],
    ['UTM', '31N 500000 0', 0, 3],
    ['UTM', 'Z 2000000 2000000', 90, 0]
  ] as const)(
    'reads %s %s without a half-cell offset',
    (overrideFormat, input, lat, lng) => {
      expect(parseUniversal(input, { overrideFormat })).toMatchObject({
        detectedFormat: overrideFormat,
        decimal: { lat, lng }
      })
    }
  )
})
