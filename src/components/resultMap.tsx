import type { Coordinates } from '@/utils/validateCoordinates'
import { Box, Flex } from '@chakra-ui/react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Map, {
  AttributionControl,
  Marker,
  type MapEvent,
  type MapRef,
  type ViewState,
  type ViewStateChangeEvent
} from 'react-map-gl/maplibre'

type Position = {
  x: number
  y: number
} | null

const MarkerIndicator = React.memo(
  ({ position, color = 'blue' }: { position: Position; color: string }) => {
    if (!position) return null
    return (
      <Box
        position={'absolute'}
        css={{
          '--height': '26px',
          '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
          '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
        }}
        top={'var(--offscreen-top)'}
        left={'var(--offscreen-left)'}
        transform={'translateX(-50%)'}
        backgroundColor={`${color}.700`}
        color={'white'}
        padding={1}
        borderRadius={'sm'}
        width={'120px'}
        height={'var(--height)'}
        textAlign={'center'}
        zIndex={5}
        pointerEvents={'none'}
        userSelect={'none'}
        willChange={'top, left'}
        fontSize={'xs'}
      >
        Marker is offscreen
      </Box>
    )
  }
)

const ResultMap = React.memo(
  ({
    coordinates,
    markerColor
  }: {
    coordinates: Coordinates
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
        const inBounds = target
          .getBounds()
          .contains([markerCoords.lng, markerCoords.lat])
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
      <Flex flex={1} position='relative'>
        <Map
          initialViewState={viewState}
          ref={mapRef}
          style={{ width: '100%', height: '235px', borderRadius: '10px' }}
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
          />
        </Map>
        {showIndicator && indicatorPosition && (
          <MarkerIndicator color={markerColor} position={indicatorPosition} />
        )}
      </Flex>
    )
  }
)

export { ResultMap }
