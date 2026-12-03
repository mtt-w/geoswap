import { useEffect, useRef, useState } from 'react'
import { useColorMode } from '@/components/ui'
import { Flex } from '@chakra-ui/react'
import { MapAttributionInfoTip } from '@geoswap/ui'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import type { Marker as MarkerInstance } from 'maplibre-gl'
import Map, {
  Marker,
  type MapEvent,
  type MapRef,
  type ViewState,
  type ViewStateChangeEvent
} from 'react-map-gl/maplibre'

import { mapLib } from './maplibre'
import { MarkerIndicator, type Position } from './markerIndicator'
import { MarkerPin } from './markerPin'

interface Coordinates {
  latitude: number
  longitude: number
}

const ResultMap = ({
  coordinates,
  markerColor,
  height = '210px'
}: {
  coordinates: Coordinates
  markerColor: string
  height?: string | number
}) => {
  const { colorMode } = useColorMode()
  const adjustedCoordinates = {
    latitude: coordinates.latitude === -90 ? -89.99 : coordinates.latitude,
    longitude: coordinates.longitude
  }
  const mapRef = useRef<MapRef>(null)
  const markerRef = useRef<MarkerInstance>(null)
  const [viewState, setViewState] = useState<ViewState>({
    ...coordinates,
    zoom: 2,
    pitch: 0,
    bearing: 0,
    padding: { top: 0, bottom: 0, left: 0, right: 0 }
  })
  const [indicatorPosition, setIndicatorPosition] = useState<Position>(null)
  const [showIndicator, setShowIndicator] = useState(false)

  const handleMapMove = (e: ViewStateChangeEvent) => {
    setViewState(e.viewState)
  }

  const handleMapRender = ({ target }: MapEvent) => {
    const marker = markerRef?.current
    const markerCoords = marker?.getLngLat()
    const inBounds = markerCoords
      ? target.getBounds().contains([markerCoords.lng, markerCoords.lat])
      : true
    if (inBounds) {
      setShowIndicator(false)
    } else if (markerCoords) {
      const markerPosition = target.project([
        markerCoords.lng,
        markerCoords.lat
      ])
      setIndicatorPosition(markerPosition)
      setShowIndicator(true)
    }
  }
  // Watch for user change to coordinates and recenter
  // use original coordinates because of some crazy infinite rerender bug!
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.jumpTo({
        center: [coordinates.longitude, coordinates.latitude],
        zoom: 2,
        pitch: 0,
        bearing: 0,
        padding: { top: 0, bottom: 0, left: 0, right: 0 }
      })
    }
  }, [coordinates])

  return (
    coordinates && (
      <Flex position='relative' height={height}>
        <Map
          initialViewState={viewState}
          mapLib={mapLib}
          ref={mapRef}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 'var(--chakra-radii-2xl)'
          }}
          mapStyle={
            colorMode === 'dark'
              ? 'https://tiles.openfreemap.org/styles/fiord'
              : geoswapLightMapStyle
          }
          onRender={handleMapRender}
          onMove={handleMapMove}
          attributionControl={false}
          pitch={0}
        >
          <Marker
            ref={markerRef}
            longitude={adjustedCoordinates.longitude}
            latitude={adjustedCoordinates.latitude}
          >
            <MarkerPin
              color={`var(--chakra-colors-${markerColor}-500)`}
              strokeColor={`var(--chakra-colors-${markerColor}-900)`}
            />
          </Marker>
        </Map>
        <MapAttributionInfoTip />
        {showIndicator && indicatorPosition && (
          <MarkerIndicator
            color={markerColor}
            position={indicatorPosition}
            onClick={() =>
              mapRef.current?.jumpTo({
                center: [
                  adjustedCoordinates.longitude,
                  adjustedCoordinates.latitude
                ]
              })
            }
          />
        )}
      </Flex>
    )
  )
}

export { ResultMap }
