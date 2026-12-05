import { Link, Text } from '@chakra-ui/react'

import { InfoTip } from './ui/toggleTip'

const mapAttributionLinks = {
  openFreeMap: 'https://openfreemap.org/',
  openMapTiles: 'https://openmaptiles.org/',
  openStreetMap: 'https://www.openstreetmap.org/copyright'
} as const

// Rendered inside the map rather than portalled, so MapLibre's gesture
// overlay covers it like the rest of the map.
const MapAttributionInfoTip = () => (
  <InfoTip
    portalled={false}
    positioning={{ placement: 'left' }}
    buttonProps={{
      position: 'absolute',
      zIndex: 3,
      right: 2,
      bottom: 1.5,
      color: 'fg.muted',
      background: 'bg/80',
      border: '1px solid',
      borderColor: 'border',
      rounded: 'full',
      'aria-label': 'Map attribution'
    }}
    contentProps={{
      paddingX: 1,
      paddingY: 1.5
    }}
  >
    <Text fontSize={'2xs'} lineHeight={1}>
      <Link
        href={mapAttributionLinks.openFreeMap}
        rel='noreferrer'
        target='_blank'
      >
        OpenFreeMap
      </Link>
      {', © '}
      <Link
        href={mapAttributionLinks.openMapTiles}
        rel='noreferrer'
        target='_blank'
      >
        OpenMapTiles
      </Link>
      {', '}
      Data from{' '}
      <Link
        href={mapAttributionLinks.openStreetMap}
        rel='noreferrer'
        target='_blank'
      >
        OpenStreetMap
      </Link>
    </Text>
  </InfoTip>
)

export { MapAttributionInfoTip, mapAttributionLinks }
