import { useRef, useState } from 'react'
import type { ColorMode } from '@/components/ui'
import { Box, Button } from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import Map, { Marker, type MapEvent, type MapRef } from 'react-map-gl/maplibre'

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
      position={'absolute'}
      zIndex={5}
      top={'var(--offscreen-top)'}
      left={'var(--offscreen-left)'}
      alignItems={'center'}
      width={'120px'}
      height={'var(--height)'}
      transform={'translateX(-50%)'}
      userSelect={'none'}
      aria-label='Recenter map on marker'
      colorPalette={color}
      css={{
        '--height': '26px',
        '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
        '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
      }}
      onClick={onClick}
      size={'2xs'}
      type='button'
      variant={'surface'}
      willChange={'top, left'}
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
    <Box position={'relative'} width={'100%'} height={'100%'}>
      <Map
        ref={mapRef}
        initialViewState={{ latitude: lat, longitude: lng, zoom }}
        mapStyle={
          colorMode === 'dark'
            ? 'https://tiles.openfreemap.org/styles/fiord'
            : geoswapLightMapStyle
        }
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

export { MarkerIndicator, type Position }
export default MapView
