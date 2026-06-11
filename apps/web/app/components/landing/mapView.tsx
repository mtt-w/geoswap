import type { ColorMode } from '@/components/ui'
import Map, { Marker } from 'react-map-gl/maplibre'

import { getMapStyle } from './mapStyle'

// The extension's MarkerPin: a filled circle with a dark outline.
const MarkerPin = ({
  color,
  strokeColor
}: {
  color: string
  strokeColor: string
}) => (
  <svg
    width='16'
    height='16'
    viewBox='0 0 16 16'
    fill='none'
    xmlns='http://www.w3.org/2000/svg'
  >
    <circle
      cx='8'
      cy='8'
      r='7'
      fill={color}
      stroke={strokeColor}
      strokeWidth='2'
    />
  </svg>
)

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
    mapStyle={getMapStyle(colorMode)}
    attributionControl={false}
    interactive={false}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
  >
    <Marker longitude={lng} latitude={lat}>
      <MarkerPin
        color={`var(--chakra-colors-${color}-500)`}
        strokeColor={`var(--chakra-colors-${color}-900)`}
      />
    </Marker>
  </Map>
)

export default MapView
