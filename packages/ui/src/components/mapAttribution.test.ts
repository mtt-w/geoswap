import { describe, expect, it } from 'vitest'

import { mapAttributionLinks } from './mapAttribution'

describe('mapAttributionLinks', () => {
  it('links every required map provider', () => {
    expect(mapAttributionLinks).toEqual({
      openFreeMap: 'https://openfreemap.org/',
      openMapTiles: 'https://openmaptiles.org/',
      openStreetMap: 'https://www.openstreetmap.org/copyright'
    })
  })
})
