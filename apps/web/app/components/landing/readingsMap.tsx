import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { HeroReading } from '@/components/landing/heroConverterState'
import type { ColorMode } from '@/components/ui'
import { Flex, IconButton, Span, useChakraContext } from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import { LuMinus, LuPlus } from 'react-icons/lu'
import Map, { Layer, Marker, Source, type MapRef } from 'react-map-gl/maplibre'

interface ReadingsMapProps {
  cardRef: RefObject<HTMLDivElement | null>
  readings: HeroReading[]
  selected: number
  onSelect: (index: number) => void
  colorMode: ColorMode
}

const worldView = { longitude: 20, latitude: 20, zoom: 1 }
const singleZoom = 9

const fitReadings = (
  map: MapRef,
  readings: HeroReading[],
  cardHeight: number
) => {
  const [a, b] = readings
  if (!a) {
    map.jumpTo({
      center: [worldView.longitude, worldView.latitude],
      zoom: worldView.zoom
    })
    return
  }
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const wideMap = width >= 800
  // Fit below the card on narrow screens, and allow for both marker labels.
  const side = Math.min(120, Math.floor(width / 3))
  const padding = wideMap
    ? {
        top: b ? Math.round(height * 0.27) : 72,
        right: b ? 200 : 80,
        bottom: b ? Math.round(height * 0.44) : 80,
        left: b ? 340 : 80
      }
    : {
        top: Math.min(cardHeight + 48, height - 82),
        right: side,
        bottom: 72,
        left: side
      }
  const other = b ?? a

  map.fitBounds(
    [
      [Math.min(a.lng, other.lng), Math.min(a.lat, other.lat)],
      [Math.max(a.lng, other.lng), Math.max(a.lat, other.lat)]
    ],
    { padding, maxZoom: singleZoom, duration: 0 }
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
  onSelect,
  colorMode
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
      fitReadings(mapRef.current, readings, cardRef.current?.offsetHeight ?? 0)
    }
  }, [cardRef, readings])

  useEffect(fit, [fit])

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
        cooperativeGestures
        onLoad={fit}
        onResize={fit}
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
            onClick={() => onSelect(index)}
            style={{ zIndex: index === selected ? 2 : 1 }}
          >
            <ReadingMarker reading={reading} isSelected={index === selected} />
          </Marker>
        ))}
      </Map>
      <Flex
        position='absolute'
        zIndex={2}
        top={{ base: 3, md: 4 }}
        right={{ base: 3, md: 4 }}
        flexDirection='column'
        overflow='hidden'
        background='bg.panel'
        border='1px solid'
        borderColor='border.emphasized'
        rounded='md'
      >
        <IconButton
          borderColor='border.emphasized'
          borderBottom='1px solid'
          aria-label='Zoom in'
          onClick={() => mapRef.current?.zoomIn()}
          rounded='none'
          size='sm'
          variant='ghost'
        >
          <LuPlus />
        </IconButton>
        <IconButton
          aria-label='Zoom out'
          onClick={() => mapRef.current?.zoomOut()}
          rounded='none'
          size='sm'
          variant='ghost'
        >
          <LuMinus />
        </IconButton>
      </Flex>
    </>
  )
}

export default ReadingsMap
