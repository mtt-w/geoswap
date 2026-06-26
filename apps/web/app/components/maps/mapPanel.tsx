import { lazy, Suspense, type ReactNode } from 'react'
import { sunkenColor } from '@/components/landing/primitives'
import { useColorMode } from '@/components/ui'
import { Box, ClientOnly, Skeleton, Text } from '@chakra-ui/react'

import { getMapAttribution } from './mapStyle'

// maplibre touches browser APIs, so the real map is lazy-loaded client-side;
// the skeleton fallback renders during SSR and while the chunk loads.
const MapView = lazy(() => import('./mapView'))

const ssrMapAttribution = getMapAttribution('light')

const MapAttribution = ({ children }: { children: ReactNode }) => (
  <Text
    position='absolute'
    zIndex={3}
    right={2}
    bottom={1.5}
    color='fg'
    fontFamily='mono'
    fontSize='2xs'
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
      overflow='hidden'
      height={`${height}px`}
      background={sunkenColor}
      border='1px solid'
      borderColor='border'
      rounded='lg'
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
      <Text
        position='absolute'
        zIndex={3}
        bottom={1.5}
        left={2}
        color='fg.muted'
        fontFamily='mono'
        fontSize='10px'
        background={{ base: 'white/80', _dark: 'gray.900/80' }}
        border='1px solid'
        borderColor='border'
        backdropFilter='blur(4px)'
        paddingX={1.5}
        paddingY={0.5}
        rounded='sm'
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
