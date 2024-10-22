import type { Coordinates } from '@/utils/validateCoordinates'
import { Box, Flex } from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'
import Map, {
  AttributionControl,
  Marker,
  type MapEvent,
  type MapRef,
  type ViewState,
  type ViewStateChangeEvent
} from 'react-map-gl/maplibre'

import { MarkerIndicator, type Position } from './markerIndicator'
import { MarkerPin } from './markerPin'

const ResultMap = React.memo(
  ({
    coordinates,
    markerColor
  }: {
    coordinates?: Coordinates
    markerColor: string
  }) => {
    const adjustedCoordinates = {
      latitude: coordinates.latitude === -90 ? -89.99 : coordinates.latitude,
      longitude: coordinates.longitude
    }
    const mapRef = useRef<MapRef>(null)
    const markerRef = useRef<maplibregl.Marker>(null)
    const [viewState, setViewState] = useState<ViewState>({
      ...coordinates,
      zoom: 2,
      pitch: 0,
      bearing: 0,
      padding: { top: 0, bottom: 0, left: 0, right: 0 }
    })
    const [indicatorPosition, setIndicatorPosition] = useState<Position>(null)
    const [showIndicator, setShowIndicator] = useState(false)

    const handleMapMove = React.useCallback(
      (e: ViewStateChangeEvent) => {
        setViewState(e.viewState)
      },

      [setViewState, adjustedCoordinates]
    )

    const handleMapRender = React.useCallback(
      ({ target }: MapEvent) => {
        const marker = markerRef?.current
        const markerCoords = marker?.getLngLat()
        const inBounds = markerCoords
          ? target.getBounds().contains([markerCoords.lng, markerCoords.lat])
          : true
        if (inBounds) {
          setShowIndicator(false)
        } else {
          const markerPosition = target.project([
            markerCoords.lng,
            markerCoords.lat
          ])
          setIndicatorPosition(markerPosition)
          setShowIndicator(true)
        }
      },
      [setShowIndicator, setIndicatorPosition, markerRef]
    )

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
        <Flex flex={1} position='relative'>
          <Map
            initialViewState={viewState}
            ref={mapRef}
            style={{
              width: '100%',
              height: '210px',
              borderRadius: 'var(--chakra-radii-2xl)'
            }}
            mapStyle='https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
            onRender={handleMapRender}
            onMove={handleMapMove}
            attributionControl={false}
            pitch={0}
          >
            <AttributionControl compact={true} />
            <Marker
              ref={markerRef}
              longitude={adjustedCoordinates.longitude}
              latitude={adjustedCoordinates.latitude}
              color={`var(--chakra-colors-${markerColor}-500)`}
              offset={[0, -15]}
            >
              <MarkerPin color={`var(--chakra-colors-${markerColor}-500)`} />
            </Marker>
          </Map>
          {showIndicator && indicatorPosition && (
            <MarkerIndicator color={markerColor} position={indicatorPosition} />
          )}
        </Flex>
      )
    )
  }
)

export { ResultMap }
