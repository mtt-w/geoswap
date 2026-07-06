import type { ColorMode } from '@/components/ui'

const lightMapStyle =
  'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
const darkMapStyle = 'https://tiles.openfreemap.org/styles/fiord'

const getMapStyle = (colorMode: ColorMode) =>
  colorMode === 'dark' ? darkMapStyle : lightMapStyle

const getMapAttribution = (colorMode: ColorMode) =>
  colorMode === 'dark' ? '© OSM · MapLibre' : '© OSM · CARTO'

export { getMapAttribution, getMapStyle }
