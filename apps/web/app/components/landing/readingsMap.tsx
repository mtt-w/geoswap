import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { HeroReading } from '@/components/landing/heroConverterState'
import { MarkerIndicator, type Position } from '@/components/maps'
import type { ColorMode } from '@/components/ui'
import {
  Flex,
  IconButton,
  Portal,
  Span,
  Tooltip,
  useChakraContext,
  type FlexProps
} from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import { LuMinus, LuPlus, LuScan } from 'react-icons/lu'
import Map, {
  Layer,
  Marker,
  Source,
  type MapEvent,
  type MapRef
} from 'react-map-gl/maplibre'

// A request to centre on one reading. The count changes on every click, so
// picking the already-selected reading again still recentres.
export type MapFocus = { index: number; count: number }

interface ReadingsMapProps {
  cardRef: RefObject<HTMLDivElement | null>
  readings: HeroReading[]
  selected: number
  focus: MapFocus | null
  onSelect: (index: number) => void
  colorMode: ColorMode
  // Ctrl + scroll to zoom, so a map in a scrolling page doesn't trap the
  // wheel. A map that fills its page can zoom on a plain scroll.
  scrollLock?: boolean
}

// The bordered panel behind the map's control buttons. Shared so the zoom
// pair and the fit button come out the same size.
const controlPanel = {
  overflow: 'hidden',
  background: 'bg.panel',
  border: '1px solid',
  borderColor: 'border.emphasized',
  rounded: 'md'
} satisfies FlexProps

const worldView = { longitude: 20, latitude: 20, zoom: 1 }

// With nothing to show, the globe just overfills the map's height so it
// reads as close up on any screen. The globe is about 163px across at zoom
// 0 and doubles with each zoom level.
const emptyZoom = (height: number) => Math.log2((height * 1.15) / 163)
const singleZoom = 9

// Room for the pin labels, which hang off the pins: A's up and to the left,
// B's down and to the right.
const labelRoom = { x: 110, y: 48 }
// A pair spans at most this tall, so it never crowds a tall map.
const pairMaxSpan = 220

const fitReadings = (
  map: MapRef,
  readings: HeroReading[],
  card: HTMLElement | null,
  duration = 0
) => {
  const [a, b] = readings
  if (!a) {
    map.jumpTo({
      center: [worldView.longitude, worldView.latitude],
      zoom: emptyZoom(map.getContainer().clientHeight)
    })
    return
  }
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const cardRight = card ? card.offsetLeft + card.offsetWidth : 0
  const cardBottom = card ? card.offsetTop + card.offsetHeight : 0
  const wideMap = width >= 800
  const side = Math.min(labelRoom.x, Math.floor(width / 4))
  // Wide maps centre the pair, labels included, in the space right of the
  // card and midway down the map. Narrow maps centre it below the card.
  const padding = wideMap
    ? b
      ? {
          top: 72,
          right: 56 + labelRoom.x,
          bottom: 72,
          left: cardRight + labelRoom.x
        }
      : { top: 72, right: 80, bottom: 80, left: 80 }
    : {
        top: Math.min(cardBottom + labelRoom.y, height - 120),
        right: side,
        bottom: labelRoom.y,
        left: side
      }
  const spare = height - padding.top - padding.bottom - pairMaxSpan
  if (b && spare > 0) {
    padding.top += Math.floor(spare / 2)
    padding.bottom += Math.ceil(spare / 2)
  }
  const other = b ?? a

  map.fitBounds(
    [
      [Math.min(a.lng, other.lng), Math.min(a.lat, other.lat)],
      [Math.max(a.lng, other.lng), Math.max(a.lat, other.lat)]
    ],
    { padding, maxZoom: singleZoom, duration }
  )
}

// MapLibre's marker wrapper is already the interactive element (role=button),
// so the pin itself stays a plain span to avoid nested buttons.
const ReadingMarker = ({
  reading,
  isSelected
}: {
  reading: HeroReading
  isSelected: boolean
}) => (
  <Span
    position='relative'
    display='block'
    boxSize='14px'
    background={`${reading.color}.solid`}
    border='2.5px solid'
    borderColor='bg'
    cursor='pointer'
    outline={isSelected ? '12px solid' : 'none'}
    outlineColor={`${reading.color}.solid/25`}
    rounded='full'
  >
    <Span
      position='absolute'
      top={reading.letter === 'A' ? '-27px' : '10px'}
      right={reading.letter === 'A' ? '14px' : undefined}
      left={reading.letter === 'A' ? undefined : '14px'}
      color='fg'
      fontFamily='mono'
      fontSize='xs'
      background='bg.panel'
      border='1px solid'
      borderColor='border.emphasized'
      whiteSpace='nowrap'
      paddingX={2}
      paddingY={0.5}
      rounded='sm'
    >
      {reading.letter} · {reading.order.replace(' ', '')}
    </Span>
  </Span>
)

const ReadingsMap = ({
  cardRef,
  readings,
  selected,
  focus,
  onSelect,
  colorMode,
  scrollLock = true
}: ReadingsMapProps) => {
  const mapRef = useRef<MapRef>(null)
  const { token } = useChakraContext()
  const [a, b] = readings
  const swapLine = b
    ? {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'LineString' as const,
          coordinates: [
            [a.lng, a.lat],
            [b.lng, b.lat]
          ]
        }
      }
    : null

  const fit = useCallback(() => {
    if (mapRef.current) {
      fitReadings(mapRef.current, readings, cardRef.current)
    }
  }, [cardRef, readings])

  useEffect(fit, [fit])

  // Picking a reading in the card eases the map in to centre on its marker.
  useEffect(() => {
    const reading = focus && readings[focus.index]
    if (mapRef.current && reading) {
      fitReadings(mapRef.current, [reading], cardRef.current, 900)
    }
  }, [cardRef, focus, readings])

  // Where each offscreen reading projects to, so its indicator can sit at the
  // nearest map edge. Judged by screen position rather than map bounds: on the
  // globe a marker on the far side still draws (faintly) inside the map, so
  // it only counts as offscreen once it projects outside the container.
  // Only re-renders when a position actually changes.
  const [offscreen, setOffscreen] = useState<Position[]>([])
  const trackOffscreen = ({ target }: MapEvent) => {
    const { clientWidth: width, clientHeight: height } = target.getContainer()
    const next = readings.map(({ lng, lat }) => {
      const { x, y } = target.project([lng, lat])
      const onScreen = x >= 0 && x <= width && y >= 0 && y <= height
      return onScreen ? null : { x: Math.round(x), y: Math.round(y) }
    })
    setOffscreen((current) =>
      JSON.stringify(current) === JSON.stringify(next) ? current : next
    )
  }

  return (
    <>
      <Map
        ref={mapRef}
        initialViewState={
          a ? { longitude: a.lng, latitude: a.lat, zoom: 6 } : worldView
        }
        mapStyle={
          colorMode === 'dark'
            ? 'https://tiles.openfreemap.org/styles/fiord'
            : geoswapLightMapStyle
        }
        attributionControl={false}
        cooperativeGestures={scrollLock}
        onLoad={fit}
        onRender={trackOffscreen}
        onResize={fit}
        // MapLibre 5's globe: curved when zoomed out, and it eases into flat
        // Mercator as you zoom in.
        projection='globe'
      >
        {swapLine && (
          <Source id='axis-swap' type='geojson' data={swapLine}>
            <Layer
              id='axis-swap-line'
              type='line'
              paint={{
                'line-color': token(
                  colorMode === 'dark' ? 'colors.gray.400' : 'colors.gray.500'
                ),
                'line-width': 1.5,
                'line-dasharray': [3, 3]
              }}
            />
          </Source>
        )}
        {readings.map((reading, index) => (
          <Marker
            key={reading.letter}
            ref={(marker) => {
              const element = marker?.getElement()
              element?.setAttribute(
                'aria-label',
                `Reading ${reading.letter}, ${reading.order}`
              )
              element?.setAttribute('aria-pressed', String(index === selected))
            }}
            longitude={reading.lng}
            latitude={reading.lat}
            onClick={() => {
              onSelect(index)
              // Recentre on the pin, keeping whatever zoom the user is at.
              mapRef.current?.easeTo({
                center: [reading.lng, reading.lat],
                duration: 600
              })
            }}
            style={{ zIndex: index === selected ? 2 : 1 }}
          >
            <ReadingMarker reading={reading} isSelected={index === selected} />
          </Marker>
        ))}
      </Map>
      {readings.map((reading, index) => (
        <MarkerIndicator
          key={reading.letter}
          color={reading.color}
          onClick={fit}
          position={offscreen[index] ?? null}
        />
      ))}
      <Flex
        position='absolute'
        zIndex={2}
        top={{ base: 3, md: 4 }}
        right={{ base: 3, md: 4 }}
        alignItems='center'
        flexDirection='column'
        gap={2}
      >
        <Flex flexDirection='column' {...controlPanel}>
          <IconButton
            borderBottomColor='border'
            aria-label='Zoom in'
            focusVisibleRing='inside'
            onClick={() => mapRef.current?.zoomIn()}
            rounded='none'
            size={{ base: 'xs', md: '2xs' }}
            variant='ghost'
          >
            <LuPlus />
          </IconButton>
          <IconButton
            aria-label='Zoom out'
            focusVisibleRing='inside'
            onClick={() => mapRef.current?.zoomOut()}
            rounded='none'
            size={{ base: 'xs', md: '2xs' }}
            variant='ghost'
          >
            <LuMinus />
          </IconButton>
        </Flex>
        {b ? (
          <Flex {...controlPanel}>
            <Tooltip.Root openDelay={300} positioning={{ placement: 'left' }}>
              <Tooltip.Trigger asChild>
                <IconButton
                  aria-label='Zoom to fit both readings'
                  focusVisibleRing='inside'
                  onClick={() => {
                    if (mapRef.current) {
                      fitReadings(
                        mapRef.current,
                        readings,
                        cardRef.current,
                        900
                      )
                    }
                  }}
                  rounded='none'
                  size={{ base: 'xs', md: '2xs' }}
                  variant='ghost'
                >
                  <LuScan />
                </IconButton>
              </Tooltip.Trigger>
              <Portal>
                <Tooltip.Positioner>
                  <Tooltip.Content>Zoom to fit both readings</Tooltip.Content>
                </Tooltip.Positioner>
              </Portal>
            </Tooltip.Root>
          </Flex>
        ) : null}
      </Flex>
    </>
  )
}

export default ReadingsMap
