import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { Badge, Button, Flex, Span, useChakraContext } from '@chakra-ui/react'
import { LuMapPin } from 'react-icons/lu'
import Map, {
  Layer,
  Marker,
  Source,
  type LngLat,
  type MapEvent,
  type MapRef
} from 'react-map-gl/maplibre'

import type { ColorMode } from '../components/ui'
import {
  globeFillZoom,
  MapControlButton,
  MapZoomControls,
  MarkerIndicator,
  paddingWithinMap,
  type Position
} from '../maps'
import { mapLib } from '../maps/maplibre'
import { geoswapLightMapStyle } from '../mapStyles'
import { formatMapPointInput, type HeroReading } from './readings'

// A request to centre on one reading. The count changes on every click, so
// picking the already-selected reading again still recentres.
export type MapFocus = { index: number; count: number }

interface ReadingsMapProps {
  cardRef: RefObject<HTMLDivElement | null>
  input: string
  readings: HeroReading[]
  selected: number
  focus: MapFocus | null
  onSelect: (index: number) => void
  // Without it (the homepage, a free account) the point button is shown
  // locked, as a Pro feature.
  onPickPoint?: (coordinate: string) => void
  colorMode: ColorMode
  // Ctrl + scroll to zoom, so a map in a scrolling page doesn't trap the
  // wheel. A map that fills its page can zoom on a plain scroll.
  scrollLock?: boolean
  // Resizes and repaints on every frame the container changes size, for a
  // map that is resized by an animation (the extension's sliding rail).
  smoothResize?: boolean
}

const worldView = { longitude: 20, latitude: 20, zoom: 1 }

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
  { duration = 0, fly = false } = {}
) => {
  const [a, b] = readings
  if (!a) {
    map.jumpTo({
      center: [worldView.longitude, worldView.latitude],
      // With nothing to show, the globe overfills the map, close up.
      zoom: globeFillZoom(map.getContainer().clientHeight)
    })
    return
  }
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  // Not laid out yet: nothing to fit to.
  if (width === 0 || height === 0) return
  // MapLibre fits within its own idea of the map's size, which only catches
  // up with the container on its next resize. A layout change (phone to
  // desktop) re-renders and refits before then, so catch it up first. Only
  // when they differ: resize() fires the resize event, which refits.
  const canvas = map.getCanvas()
  if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
    map.resize()
  }
  const cardRight = card ? card.offsetLeft + card.offsetWidth : 0
  const cardBottom = card ? card.offsetTop + card.offsetHeight : 0
  const wideMap = width >= 800
  const side = Math.min(labelRoom.x, Math.floor(width / 4))
  // Wide maps centre the pair, labels included, in the space right of the
  // card and midway down the map. Narrow maps centre it below the card.
  const labelPadding = wideMap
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
  const spare = height - labelPadding.top - labelPadding.bottom - pairMaxSpan
  if (b && spare > 0) {
    labelPadding.top += Math.floor(spare / 2)
    labelPadding.bottom += Math.ceil(spare / 2)
  }
  const padding = paddingWithinMap(labelPadding, width, height)
  if (fly) {
    map.flyTo({
      center: [a.lng, a.lat],
      zoom: Math.max(map.getZoom(), singleZoom),
      offset: [
        (padding.left - padding.right) / 2,
        (padding.top - padding.bottom) / 2
      ]
    })
    return
  }
  const other = b ?? a

  map.fitBounds(
    [
      [Math.min(a.lng, other.lng), Math.min(a.lat, other.lat)],
      [Math.max(a.lng, other.lng), Math.max(a.lat, other.lat)]
    ],
    {
      padding,
      maxZoom: singleZoom,
      duration
    }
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
  input,
  readings,
  selected,
  focus,
  onSelect,
  onPickPoint,
  colorMode,
  scrollLock = true,
  smoothResize = false
}: ReadingsMapProps) => {
  const mapRef = useRef<MapRef>(null)
  const resizeObserver = useRef<ResizeObserver | null>(null)
  const pickerButtonRef = useRef<HTMLButtonElement>(null)
  // Picking belongs to the readings it began on, so a new result ends it.
  const [pickReadings, setPickReadings] = useState<HeroReading[] | null>(null)
  const pickingPoint = !!onPickPoint && pickReadings === readings
  // The matching URL result starts the flight once its layout is available.
  const pointSelection = useRef<{ input: string; applied: boolean } | null>(
    null
  )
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

  // Kept as a callback: it is an effect dependency, so its identity decides
  // when the map refits.
  const fit = useCallback(() => {
    if (mapRef.current) {
      fitReadings(mapRef.current, readings, cardRef.current)
    }
  }, [cardRef, readings])

  useEffect(() => {
    const map = mapRef.current
    const pick = pointSelection.current
    if (map && pick?.input === input && !pick.applied) {
      pick.applied = true
      fitReadings(map, readings, cardRef.current, { fly: true })
      return
    }
    pointSelection.current = null
    fit()
  }, [cardRef, fit, input, readings])

  // A picked result keeps its viewport through layout changes, including the
  // resize when the results panel first opens.
  const fitOnLayout = () => {
    if (!pointSelection.current) fit()
  }

  // With smoothResize. MapLibre's own resize tracking is throttled (about
  // every 50 ms), so a container that changes size every frame, as when the
  // conversions rail slides in, would leave the canvas the wrong size between
  // steps and the map would stutter. The map tracks its container here
  // instead, resizing on every change, before the frame is painted.
  const trackContainerSize = ({ target }: MapEvent) => {
    resizeObserver.current?.disconnect()
    resizeObserver.current = new ResizeObserver(() => target.resize())
    resizeObserver.current.observe(target.getContainer())
  }
  useEffect(() => () => resizeObserver.current?.disconnect(), [])

  const pickPoint = (point: LngLat) => {
    const map = mapRef.current
    if (!map || !onPickPoint || pointSelection.current?.applied === false)
      return
    const coordinate = formatMapPointInput(point)
    const alreadyConverted = coordinate === input
    pointSelection.current = { input: coordinate, applied: alreadyConverted }
    setPickReadings(null)
    if (alreadyConverted) {
      fitReadings(map, readings, cardRef.current, { fly: true })
    } else {
      onPickPoint(coordinate)
    }
  }

  useEffect(() => {
    if (!pickingPoint) return
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPickReadings(null)
    }
    document.addEventListener('keydown', cancelOnEscape)
    return () => document.removeEventListener('keydown', cancelOnEscape)
  }, [pickingPoint])

  // Picking a reading in the card eases the map in to centre on its marker.
  useEffect(() => {
    const reading = focus && readings[focus.index]
    if (mapRef.current && reading) {
      fitReadings(mapRef.current, [reading], cardRef.current, { duration: 900 })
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
        mapLib={mapLib}
        initialViewState={
          a ? { longitude: a.lng, latitude: a.lat, zoom: 6 } : worldView
        }
        mapStyle={
          colorMode === 'dark'
            ? 'https://tiles.openfreemap.org/styles/fiord'
            : geoswapLightMapStyle
        }
        attributionControl={false}
        // Pinned to its container rather than sized as a percentage of it,
        // so it fills a container whose height comes from flex layout.
        style={{ position: 'absolute', inset: 0 }}
        cooperativeGestures={scrollLock}
        cursor={pickingPoint ? 'crosshair' : undefined}
        onClick={
          pickingPoint
            ? (event) => {
                // MapLibre unprojects empty space to the globe's horizon,
                // which projects back away from the click.
                const { x, y } = event.target.project(event.lngLat)
                if (Math.hypot(x - event.point.x, y - event.point.y) < 1) {
                  pickPoint(event.lngLat)
                }
              }
            : undefined
        }
        onLoad={(event) => {
          if (smoothResize) trackContainerSize(event)
          fitOnLayout()
        }}
        onRender={trackOffscreen}
        onResize={({ target }) => {
          fitOnLayout()
          // Resizing the canvas clears it, and MapLibre would only paint it
          // again on the next frame. Paint now, so a map resizing every frame
          // never shows a cleared canvas.
          if (smoothResize) target.redraw()
        }}
        // MapLibre 5's globe: curved when zoomed out, and it eases into flat
        // Mercator as you zoom in.
        projection='globe'
        trackResize={!smoothResize}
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
            onClick={(event) => {
              event.originalEvent.stopPropagation()
              onSelect(index)
              // Recentre on the pin, keeping whatever zoom the user is at.
              mapRef.current?.easeTo({
                center: [reading.lng, reading.lat],
                duration: 600
              })
            }}
            style={{
              zIndex: index === selected ? 2 : 1,
              pointerEvents: pickingPoint ? 'none' : 'auto'
            }}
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
      <MapZoomControls
        top={2}
        right={2}
        gap={0.5}
        fit={
          b
            ? {
                label: 'Zoom to fit both readings',
                onFit: () => {
                  if (mapRef.current) {
                    fitReadings(mapRef.current, readings, cardRef.current, {
                      duration: 900
                    })
                  }
                }
              }
            : undefined
        }
        mapRef={mapRef}
        tooltipPlacement='left'
      >
        {onPickPoint ? (
          <MapControlButton
            ref={pickerButtonRef}
            aria-label='Set a point on the map'
            aria-pressed={pickingPoint}
            colorPalette={pickingPoint ? 'blue' : undefined}
            onClick={() => setPickReadings(pickingPoint ? null : readings)}
            tooltip={
              pickingPoint ? 'Cancel point selection' : 'Set a point on the map'
            }
            tooltipPlacement='left'
            variant={pickingPoint ? 'subtle' : 'ghost'}
          >
            <LuMapPin />
          </MapControlButton>
        ) : (
          <MapControlButton
            aria-disabled
            aria-label='Set a point on the map (Pro)'
            tooltip={
              <Flex alignItems='center' gap={1.5}>
                Set a point on the map
                <Badge
                  fontFamily='mono'
                  fontWeight='bold'
                  colorPalette='yellow'
                  size='xs'
                  variant='subtle'
                >
                  Pro
                </Badge>
              </Flex>
            }
            tooltipPlacement='left'
          >
            <LuMapPin />
          </MapControlButton>
        )}
      </MapZoomControls>
      {pickingPoint ? (
        <Flex
          position='absolute'
          zIndex={2}
          bottom={8}
          alignItems='center'
          justifyContent='center'
          gap={2}
          width='fit-content'
          background='bg.panel'
          borderWidth={1}
          borderColor='border.emphasized'
          insetInline={2}
          marginInline='auto'
          paddingBlock={1}
          paddingInline={2}
          rounded='md'
        >
          <Span fontSize='xs' role='status'>
            Click or tap to set a point.
          </Span>
          <Button
            onClick={(event) => {
              const center = mapRef.current?.getCenter()
              if (event.detail === 0) pickerButtonRef.current?.focus()
              if (center) pickPoint(center)
            }}
            size='2xs'
            variant='outline'
          >
            Use map center
          </Button>
        </Flex>
      ) : null}
    </>
  )
}

export default ReadingsMap
