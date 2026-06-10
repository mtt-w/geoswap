import { lazy, Suspense } from 'react'
import { useColorMode } from '@/components/ui'
import { Box, ClientOnly, Text } from '@chakra-ui/react'

import { sunkenColor } from './primitives'

// maplibre touches browser APIs, so the real map is lazy-loaded client-side;
// the stylized fallback renders during SSR and while the chunk loads.
const MapView = lazy(() => import('./mapView'))

const Graticule = ({ color }: { color: 'blue' | 'lime' }) => {
  const c = `var(--chakra-colors-${color}-500)`
  return (
    <Box
      asChild
      position='absolute'
      inset={0}
      width='full'
      height='full'
      pointerEvents='none'
      zIndex={2}
    >
      <svg>
        <defs>
          <pattern
            id={`grat-${color}`}
            width='38'
            height='38'
            patternUnits='userSpaceOnUse'
          >
            <path
              d='M 38 0 L 0 0 0 38'
              fill='none'
              stroke='currentColor'
              strokeOpacity='0.08'
              strokeWidth='1'
            />
          </pattern>
          <radialGradient id={`mglow-${color}`} cx='50%' cy='50%' r='50%'>
            <stop offset='0%' stopColor={c} stopOpacity='0.16' />
            <stop offset='60%' stopColor={c} stopOpacity='0' />
          </radialGradient>
        </defs>
        <rect width='100%' height='100%' fill={`url(#grat-${color})`} />
        <rect width='100%' height='100%' fill={`url(#mglow-${color})`} />
        <line
          x1='50%'
          y1='0'
          x2='50%'
          y2='100%'
          stroke={c}
          strokeWidth='1'
          strokeDasharray='2 5'
          opacity='0.5'
        />
        <line
          x1='0'
          y1='50%'
          x2='100%'
          y2='50%'
          stroke={c}
          strokeWidth='1'
          strokeDasharray='2 5'
          opacity='0.5'
        />
      </svg>
    </Box>
  )
}

// Offline / SSR fallback — abstract landmass shapes with a positioned marker.
const StylizedMap = ({
  lat,
  lng,
  color
}: {
  lat: number
  lng: number
  color: 'blue' | 'lime'
}) => (
  <Box position='absolute' inset={0} background={sunkenColor}>
    <Box
      asChild
      position='absolute'
      inset={0}
      width='full'
      height='full'
      opacity={0.3}
      color={{ base: 'gray.300', _dark: 'gray.700' }}
    >
      <svg viewBox='0 0 360 180' preserveAspectRatio='none'>
        <path
          d='M 60 50 Q 80 40 120 55 L 130 80 Q 110 90 95 85 L 75 75 Z'
          fill='currentColor'
        />
        <path
          d='M 180 40 Q 240 30 280 55 L 290 85 Q 250 95 200 80 L 175 60 Z'
          fill='currentColor'
        />
        <path
          d='M 90 100 Q 110 105 115 130 L 105 155 Q 90 145 85 125 Z'
          fill='currentColor'
        />
        <path
          d='M 230 105 Q 260 110 270 135 L 255 160 Q 235 150 225 130 Z'
          fill='currentColor'
        />
      </svg>
    </Box>
    <Box
      position='absolute'
      left={`${((lng + 180) / 360) * 100}%`}
      top={`${((90 - lat) / 180) * 100}%`}
      transform='translate(-50%,-50%)'
      width='14px'
      height='14px'
      rounded='full'
      background={`${color}.500`}
      border='2px solid'
      borderColor='gray.950'
    />
  </Box>
)

export interface MapPanelProps {
  lat: number
  lng: number
  color?: 'blue' | 'lime'
  height?: number
  zoom?: number
}

const MapPanel = ({
  lat,
  lng,
  color = 'blue',
  height = 200,
  zoom = 10
}: MapPanelProps) => {
  const { colorMode } = useColorMode()
  const fallback = <StylizedMap lat={lat} lng={lng} color={color} />
  return (
    <Box
      position='relative'
      height={`${height}px`}
      rounded='lg'
      overflow='hidden'
      border='1px solid'
      borderColor='border'
      background={sunkenColor}
    >
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <MapView
            key={`${lat},${lng},${colorMode}`}
            lat={lat}
            lng={lng}
            zoom={zoom}
            color={color}
            colorMode={colorMode}
          />
        </Suspense>
      </ClientOnly>
      <Graticule color={color} />
      <Text
        position='absolute'
        bottom={1.5}
        left={2}
        zIndex={3}
        fontFamily='mono'
        fontSize='10px'
        color='fg.muted'
        background={{ base: 'white/80', _dark: 'gray.900/80' }}
        backdropFilter='blur(4px)'
        paddingX={1.5}
        paddingY={0.5}
        rounded='sm'
        border='1px solid'
        borderColor='border'
      >
        {lat.toFixed(4)}, {lng.toFixed(4)}
      </Text>
      <Text
        position='absolute'
        bottom={1.5}
        right={2}
        zIndex={3}
        fontFamily='mono'
        fontSize='9px'
        color='fg.subtle'
      >
        © OSM · CARTO
      </Text>
    </Box>
  )
}

export { MapPanel }
