import 'maplibre-gl/dist/maplibre-gl.css'

import { mapLib } from '@/components/maps/maplibre'
import type { ColorMode } from '@/components/ui'
import { Span } from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import type { Map as MapLibreMap } from 'maplibre-gl'
import Map, { Marker } from 'react-map-gl/maplibre'

const nullIsland = { longitude: 0, latitude: 0 }

// Close enough to see the empty ocean, far enough to see the coast of Africa.
const landingZoom = 3.4

// Room for the card: beside the pin on wide screens, above it on phones.
const cardPadding = (map: MapLibreMap) => {
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  return width >= 768
    ? { top: 0, right: 0, bottom: 0, left: Math.min(width / 2, 560) }
    : { top: 0, right: 0, bottom: Math.min(height / 2, 360), left: 0 }
}

// The pin on Null Island, pulsing like a live location.
const NullIslandPin = () => (
  <Span position='relative' display='block' boxSize='16px'>
    <Span
      position='absolute'
      background='blue.solid/40'
      animation='ping'
      _motionReduce={{ animation: 'none' }}
      inset={0}
      rounded='full'
    />
    <Span
      position='absolute'
      background='blue.solid'
      border='3px solid'
      borderColor='bg'
      boxShadow='md'
      inset={0}
      rounded='full'
    />
    <Span
      position='absolute'
      top='-30px'
      left='50%'
      color='fg'
      fontFamily='mono'
      fontSize='xs'
      background='bg.panel'
      border='1px solid'
      borderColor='border.emphasized'
      transform='translateX(-50%)'
      whiteSpace='nowrap'
      paddingX={2}
      paddingY={0.5}
      rounded='sm'
    >
      Null Island · 0, 0
    </Span>
  </Span>
)

// A still map that drops in from the globe to Null Island. Lazy-loaded, since
// MapLibre needs the browser.
const NullIslandMap = ({ colorMode }: { colorMode: ColorMode }) => (
  <Map
    mapLib={mapLib}
    initialViewState={{ ...nullIsland, zoom: 1 }}
    mapStyle={
      colorMode === 'dark'
        ? 'https://tiles.openfreemap.org/styles/fiord'
        : geoswapLightMapStyle
    }
    attributionControl={false}
    style={{ position: 'absolute', inset: 0 }}
    interactive={false}
    onLoad={({ target }) => {
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
      target.flyTo({
        center: [nullIsland.longitude, nullIsland.latitude],
        zoom: landingZoom,
        padding: cardPadding(target),
        duration: reduceMotion ? 0 : 2400
      })
    }}
    onResize={({ target }) =>
      target.jumpTo({
        center: [nullIsland.longitude, nullIsland.latitude],
        padding: cardPadding(target)
      })
    }
    projection='globe'
  >
    <Marker {...nullIsland}>
      <NullIslandPin />
    </Marker>
  </Map>
)

export default NullIslandMap
