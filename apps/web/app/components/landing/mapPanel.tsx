import { lazy, Suspense, type ReactNode } from 'react'
import { useColorMode } from '@/components/ui'
import { Box, ClientOnly, Skeleton, Text } from '@chakra-ui/react'

import { getMapAttribution } from './mapStyle'
import { sunkenColor } from './primitives'

// maplibre touches browser APIs, so the real map is lazy-loaded client-side;
// the skeleton fallback renders during SSR and while the chunk loads.
const MapView = lazy(() => import('./mapView'))

const ssrMapAttribution = getMapAttribution('light')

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

const MapAttribution = ({ children }: { children: ReactNode }) => (
  <Text
    position='absolute'
    bottom={1.5}
    right={2}
    zIndex={3}
    fontFamily='mono'
    fontSize='2xs'
    color='fg'
  >
    {children}
  </Text>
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
  const fallback = <Skeleton position='absolute' inset={0} />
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
      <ClientOnly
        fallback={<MapAttribution>{ssrMapAttribution}</MapAttribution>}
      >
        <MapAttribution>{getMapAttribution(colorMode)}</MapAttribution>
      </ClientOnly>
    </Box>
  )
}

export { MapPanel }
