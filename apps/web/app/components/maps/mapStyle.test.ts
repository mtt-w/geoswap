import { describe, expect, it } from 'vitest'

import { getMapAttribution, getMapStyle } from './mapStyle'

describe('getMapStyle', () => {
  it('uses CARTO Voyager in light mode', () => {
    expect(getMapStyle('light')).toBe(
      'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
    )
  })

  it('uses OpenFreeMap Fiord in dark mode', () => {
    expect(getMapStyle('dark')).toBe(
      'https://tiles.openfreemap.org/styles/fiord'
    )
  })
})

describe('getMapAttribution', () => {
  it('credits CARTO in light mode', () => {
    expect(getMapAttribution('light')).toBe('© OSM · CARTO')
  })

  it('credits MapLibre in dark mode', () => {
    expect(getMapAttribution('dark')).toBe('© OSM · MapLibre')
  })
})
