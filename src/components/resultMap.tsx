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

const MarkerIndicator = React.memo(({ position }: { position: Position }) => {
  if (!position) return null
  return (
    <Box
      position='absolute'
      css={{
        '--height': '26px',
        '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
        '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
      }}
      top='var(--offscreen-top)'
      left='var(--offscreen-left)'
      transform='translateX(-50%)'
      backgroundColor='blue.500'
      color='white'
      padding={1}
      borderRadius='sm'
      width='120px'
      height='var(--height)'
      textAlign='center'
      zIndex={5}
      pointerEvents={'none'}
      userSelect={'none'}
    >
      Marker is offscreen
    </Box>
  )
})

const ResultMap = React.memo(
  ({ coordinates }: { coordinates: Coordinates }) => {
    const adjustedCoordinates = {
      latitude: coordinates.latitude === -90 ? -89.99 : coordinates.latitude,
      longitude: coordinates.longitude
    }
    const mapRef = useRef<MapRef>(null)
    const [viewState, setViewState] = useState<ViewState>({
      ...coordinates,
      zoom: 2,
      pitch: 0,
      bearing: 0,
      padding: { top: 0, bottom: 0, left: 0, right: 0 }
    })
    const [indicatorPosition, setIndicatorPosition] = useState<Position>(null)
    const [mapSize, setMapSize] = useState<Position>(null)
    const [showIndicator, setShowIndicator] = useState(false)

    const updateShowPosition = useCallback(() => {
      if (indicatorPosition && mapSize) {
        const isOffScreen =
          indicatorPosition.x <= 0 ||
          indicatorPosition.x >= mapSize.x ||
          indicatorPosition.y <= 0 ||
          indicatorPosition.y >= mapSize.y
        setShowIndicator(isOffScreen)
      }
    }, [indicatorPosition, mapSize])

    const handleMapMove = React.useCallback(
      (e: ViewStateChangeEvent) => {
        setViewState(e.viewState)
      },

      [setViewState, adjustedCoordinates]
    )

    const handleMapLoad = React.useCallback(
      (e: MapEvent) => {
        const container = e.target.getContainer()
        setMapSize({ x: container.offsetWidth, y: container.offsetHeight })
      },
      [setMapSize]
    )

    const handleMapRender = React.useCallback(
      (e: MapEvent) => {
        const markerPosition = e.target.project([
          adjustedCoordinates.longitude,
          adjustedCoordinates.latitude
        ])
        setIndicatorPosition(markerPosition)
        updateShowPosition()
      },
      [setMapSize, updateShowPosition, adjustedCoordinates]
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
    }, [coordinates, setIndicatorPosition, setMapSize])

    return (
      <Flex flex={1} position='relative'>
        <Map
          initialViewState={viewState}
          ref={mapRef}
          style={{ width: '100%', height: '235px', borderRadius: '10px' }}
          mapStyle='https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
          onMove={handleMapMove}
          onLoad={handleMapLoad}
          onRender={handleMapRender}
          attributionControl={false}
        >
          <AttributionControl
            compact={true}
            //@ts-ignore
            className='d'
          />
          <Marker
            longitude={adjustedCoordinates.longitude}
            latitude={adjustedCoordinates.latitude}
            color='var(--chakra-colors-blue-500)'
          />
        </Map>
        {showIndicator && indicatorPosition && (
          <MarkerIndicator position={indicatorPosition} />
        )}
      </Flex>
    )
  }
)

export { ResultMap }
