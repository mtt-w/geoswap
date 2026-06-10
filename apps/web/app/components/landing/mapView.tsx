import type { ColorMode } from '@/components/ui'
import type { StyleSpecification } from 'maplibre-gl'
import Map, { Marker } from 'react-map-gl/maplibre'

const makeStyle = (colorMode: ColorMode): StyleSpecification => {
  const variant = colorMode === 'dark' ? 'dark_all' : 'light_all'
  return {
    version: 8,
    sources: {
      carto: {
        type: 'raster',
        tiles: ['a', 'b', 'c'].map(
          (s) =>
            `https://${s}.basemaps.cartocdn.com/${variant}/{z}/{x}/{y}{r}.png`
        ),
        tileSize: 256,
        attribution: '© OpenStreetMap © CARTO'
      }
    },
    layers: [
      {
        id: 'bg',
        type: 'background',
        paint: {
          'background-color': colorMode === 'dark' ? '#0d1f33' : '#e6ebf2'
        }
      },
      { id: 'carto', type: 'raster', source: 'carto' }
    ]
  }
}

export interface MapViewProps {
  lat: number
  lng: number
  zoom: number
  color: 'blue' | 'lime'
  colorMode: ColorMode
}

// Static (non-interactive) basemap with a marker pin. Keyed by coordinates
// from MapPanel so a preset change remounts at the new center.
const MapView = ({ lat, lng, zoom, color, colorMode }: MapViewProps) => (
  <Map
    initialViewState={{ latitude: lat, longitude: lng, zoom }}
    mapStyle={makeStyle(colorMode)}
    attributionControl={false}
    interactive={false}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
  >
    <Marker longitude={lng} latitude={lat}>
      <svg width='22' height='22' viewBox='0 0 22 22'>
        <circle
          cx='11'
          cy='11'
          r='10'
          fill={`var(--chakra-colors-${color}-500)`}
          opacity='0.22'
        />
        <circle
          cx='11'
          cy='11'
          r='6'
          fill={`var(--chakra-colors-${color}-500)`}
          stroke='var(--chakra-colors-gray-950)'
          strokeWidth='2'
        />
      </svg>
    </Marker>
  </Map>
)

export default MapView
