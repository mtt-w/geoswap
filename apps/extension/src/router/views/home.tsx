import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo, useState } from 'react'
import { useSubmitCoordinates } from '@/components/coordinateForm'
import { Tooltip } from '@/components/ui'
import useIsProAccount from '@/hooks/useIsProAccount'
import { useStorage } from '@/hooks/useStorage'
import { normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import { storedConversion } from '@/utils/storedConversion'
import { chakra, Flex, IconButton, Stack, Text } from '@chakra-ui/react'
import {
  demoPresets,
  FmtTag,
  formatHintFor,
  ReadingsWorkspace,
  type ReadingLocation
} from '@geoswap/ui/converter'
import { LuShuffle } from 'react-icons/lu'

const funFacts = [
  'One degree of latitude is roughly 111 km (69 miles).',
  'At the Equator, one degree of longitude is about 111 km wide.',
  'Decimal Degree (DD) coordinates may use either (lat, lon) or (lon, lat) ordering.',
  'Degrees Minutes Seconds (DMS) is the oldest, widely used coordinate format.',
  'DMS coordinates use symbols like ° ′ ″ for degrees, minutes, and seconds.',
  'There are 60 minutes in one degree and 60 seconds in one minute.',
  'Decimal Minutes (DDM) are commonly used in marine navigation.',
  '0° longitude is the Prime Meridian, which passes through Greenwich.',
  'Coordinates of (0, 0) in the Atlantic Ocean are jokingly called “Null Island.”',
  'GeoJSON stores coordinates in longitude, latitude order.',
  'Many bugs in GIS come from accidentally swapping latitude and longitude.',
  'UTM divides Earth into 60 vertical zones.',
  'Each UTM zone spans 6 degrees of longitude.',
  'UTM coordinates are measured in meters instead of degrees.',
  'UTM was designed for accurate local measurements.',
  'MGRS is heavily used by military organizations and NATO and is based on UTM.',
  'Geohashes turn coordinates into short alphanumeric strings.',
  'In Decimal Degree, 5 decimal places is about 1 meter, 6 is about 10 cm — 15 means you’re tracking atoms.',
  'Web Mercator is the most common map projection on the internet.',
  'The Earth is not a perfect sphere — most coordinate systems use an ellipsoid model.',
  'Buildings, trees, and weather can reduce GPS accuracy.',
  'Antarctica contains every line of longitude.',
  'Not all maps use north as “up.”',
  'Mars, the Moon, and other planets also use latitude and longitude systems.',
  'Some coordinate systems include altitude or elevation as a third value (x, y, z).',
  'The Earth rotates at roughly 1,670 km/h (1,037 mph) at the Equator.',
  'GPS requires signals from at least 4 satellites for a full 3D fix.'
]

const getRandomFunFactIndex = (currentIndex?: number) => {
  if (currentIndex === undefined || funFacts.length < 2) {
    return Math.floor(Math.random() * funFacts.length)
  }

  const nextIndex = Math.floor(Math.random() * (funFacts.length - 1))

  return nextIndex >= currentIndex ? nextIndex + 1 : nextIndex
}

const FunFact = () => {
  const [index, setIndex] = useState(getRandomFunFactIndex)

  return (
    <Stack
      gap={1}
      paddingTop={2}
      paddingBottom={3}
      borderColor='border.muted'
      borderTopWidth={1}
      paddingX={3}
    >
      <Flex alignItems='center' justifyContent='space-between' gap={2}>
        <Text
          color='fg.muted'
          fontFamily='mono'
          fontSize='xs'
          letterSpacing='0.06em'
          textTransform='uppercase'
        >
          Did you know
        </Text>
        <Tooltip content='Another fact' openDelay={300}>
          <IconButton
            color='fg.muted'
            aria-label='Another fact'
            onClick={() =>
              setIndex((current) => getRandomFunFactIndex(current))
            }
            size='2xs'
            variant='ghost'
          >
            <LuShuffle />
          </IconButton>
        </Tooltip>
      </Flex>
      <Text color='fg.muted' fontSize='xs'>
        {funFacts[index]}
      </Text>
    </Stack>
  )
}

// The readings card before anything is converted: where to type, the
// examples (each converts at once), and a fun fact.
const Examples = ({
  canPickPoint,
  onExample
}: {
  canPickPoint: boolean
  onExample: (raw: string) => void
}) => (
  <>
    <Stack gap={3} padding={3}>
      <Stack gap={1}>
        <Text fontSize='sm' fontWeight='medium'>
          Convert a coordinate
        </Text>
        <Text color='fg.muted' fontSize='xs'>
          {canPickPoint
            ? 'Enter a coordinate, try an example, or use the pin button on the map.'
            : 'Enter a coordinate above or try an example.'}
        </Text>
      </Stack>
      <Stack gap={1.5}>
        {demoPresets.map((preset) => (
          <chakra.button
            key={preset.tab}
            alignItems='center'
            gap={2}
            display='flex'
            fontFamily='mono'
            fontSize='xs'
            textAlign='start'
            _hover={{ color: 'blue.fg' }}
            cursor='pointer'
            aria-label={`Convert the ${preset.tab} example ${preset.raw}`}
            focusVisibleRing='outside'
            onClick={() => onExample(preset.raw)}
            rounded='sm'
            type='button'
          >
            <FmtTag flexShrink={0} textTransform='uppercase'>
              {preset.tab}
            </FmtTag>
            {preset.raw}
          </chakra.button>
        ))}
      </Stack>
    </Stack>
    <FunFact />
  </>
)

// The converter: one map with every reading of the submitted coordinate and
// the conversions of the one picked. It shows the stored result as it is and
// never parses on render; display settings apply on top.
export const Home = () => {
  const submit = useSubmitCoordinates()
  const isPro = useIsProAccount()
  const { value: submitted } = useStorage(storeSubmitted)
  const { value: inputValue } = useStorage(storeSubmittedValue)
  const { value: fallbackInfo } = useStorage(storeFormatFallback)
  const { value: storedSettings } = useStorage(storeUserSettings)
  const preferences = normalizeUserSettings(storedSettings)
  const result = useMemo(
    () => storedConversion(submitted, inputValue, fallbackInfo),
    [fallbackInfo, inputValue, submitted]
  )
  // Location lookups aren't in the extension yet. Free accounts see the row
  // locked, as a Pro feature.
  const locations = isPro
    ? undefined
    : Object.fromEntries(
        result.readings.map((reading) => [
          reading.letter,
          { status: 'locked' } satisfies ReadingLocation
        ])
      )
  const convert = (input: string) => submit(input, formatHintFor(input))

  return (
    <ReadingsWorkspace
      animateRail
      fillsPage
      height={{ base: 'full', md: 'full', lg: 'full' }}
      locations={locations}
      onPickPoint={isPro ? convert : undefined}
      placeholder={<Examples canPickPoint={isPro} onExample={convert} />}
      preferences={preferences}
      result={result}
      scrollLock={false}
      showProjections={isPro}
      wide
    />
  )
}
