import { useRef, useState } from 'react'
import type { ColorMode } from '@/components/ui'
import { Box, Button } from '@chakra-ui/react'
import Map, { Marker, type MapEvent, type MapRef } from 'react-map-gl/maplibre'

import { getMapStyle } from './mapStyle'

type Position = {
  x: number
  y: number
} | null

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

const MarkerIndicator = ({
  position,
  color = 'blue',
  onClick
}: {
  position: Position
  color: string
  onClick: () => void
}) => {
  if (!position) return null

  return (
    <Button
      type='button'
      aria-label='Recenter map on marker'
      onClick={onClick}
      position={'absolute'}
      css={{
        '--height': '26px',
        '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
        '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
      }}
      height={'var(--height)'}
      top={'var(--offscreen-top)'}
      left={'var(--offscreen-left)'}
      transform={'translateX(-50%)'}
      alignItems={'center'}
      variant={'surface'}
      colorPalette={color}
      width={'120px'}
      zIndex={5}
      userSelect={'none'}
      willChange={'top, left'}
      size={'2xs'}
    >
      Marker is offscreen
    </Button>
  )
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
const MapView = ({ lat, lng, zoom, color, colorMode }: MapViewProps) => {
  const mapRef = useRef<MapRef>(null)
  const markerRef = useRef<maplibregl.Marker>(null)
  const [indicatorPosition, setIndicatorPosition] = useState<Position>(null)
  const [showIndicator, setShowIndicator] = useState(false)

  const handleMapRender = ({ target }: MapEvent) => {
    const marker = markerRef.current
    const markerCoords = marker?.getLngLat()
    const inBounds = markerCoords
      ? target.getBounds().contains([markerCoords.lng, markerCoords.lat])
      : true

    if (inBounds) {
      setShowIndicator(false)
      return
    }

    if (markerCoords) {
      setIndicatorPosition(target.project([markerCoords.lng, markerCoords.lat]))
      setShowIndicator(true)
    }
  }

  return (
    <Box width={'100%'} height={'100%'} position={'relative'}>
      <Map
        ref={mapRef}
        initialViewState={{ latitude: lat, longitude: lng, zoom }}
        mapStyle={getMapStyle(colorMode)}
        attributionControl={false}
        interactive={true}
        onRender={handleMapRender}
      >
        <Marker ref={markerRef} longitude={lng} latitude={lat}>
          <MarkerPin
            color={`var(--chakra-colors-${color}-500)`}
            strokeColor={`var(--chakra-colors-fg)`}
          />
        </Marker>
      </Map>
      {showIndicator && indicatorPosition && (
        <MarkerIndicator
          color={color}
          position={indicatorPosition}
          onClick={() => mapRef.current?.jumpTo({ center: [lng, lat] })}
        />
      )}
    </Box>
  )
}

export default MapView
