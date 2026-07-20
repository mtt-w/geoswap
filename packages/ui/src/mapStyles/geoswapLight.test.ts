import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { describe, expect, it } from 'vitest'

import { geoswapLightMapStyle } from './index'

const getPaint = (layerId: string) => {
  const layer = geoswapLightMapStyle.layers.find(({ id }) => id === layerId)

  if (!layer || !('paint' in layer)) {
    throw new Error(`Missing paint for map layer: ${layerId}`)
  }

  return layer.paint
}

describe('geoswapLightMapStyle', () => {
  it('is a valid MapLibre style', () => {
    expect(validateStyleMin(geoswapLightMapStyle)).toEqual([])
  })

  it('loads all remote map assets from OpenFreeMap', () => {
    const urls = JSON.stringify(geoswapLightMapStyle).match(/https:[^"}]+/g)

    expect(urls).not.toBeNull()
    expect(
      urls?.every((url) => url.startsWith('https://tiles.openfreemap.org/'))
    ).toBe(true)
  })

  it('uses the GeoSwap Voyager palette for key map features', () => {
    expect(getPaint('background')).toMatchObject({
      'background-color': '#faf8f4'
    })
    expect(getPaint('water')).toMatchObject({ 'fill-color': '#a9d6eb' })
    expect(getPaint('park')).toMatchObject({ 'fill-color': '#dcebcf' })
    expect(getPaint('highway-motorway')).toMatchObject({
      'line-color': '#ffe8ad'
    })
  })
})
