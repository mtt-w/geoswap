import { useState } from 'react'
import { PageWrapper } from '@/components'
import { CoordinateForm } from '@/components/coordinateForm'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Box, Button, Flex, Text } from '@chakra-ui/react'
import { LuSparkles } from 'react-icons/lu'
import { Navigate } from 'react-router'

const funFacts = [
  'One degree of latitude is roughly 111 km (69 miles).',
  'At the Equator, one degree of longitude is about 111 km wide.',
  'Decimal Degree (DD) coordinates may use either (lat, lon) or (lon, lat) ordering.',
  'Degrees Minutes Seconds (DMS) is the oldest, widely used coordinate format.',
  'DMS coordinates use symbols like ° \′ ″ for degrees, minutes, and seconds.',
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

export const Home = () => {
  const { value: submitted } = useStorage(storeSubmitted)
  const [funFactIndex, setFunFactIndex] = useState(getRandomFunFactIndex)
  const funFact = funFacts[funFactIndex]

  if (submitted && !('error' in submitted)) {
    return <Navigate to='/results' replace />
  }

  return (
    <PageWrapper gap={2}>
      <Box marginTop='auto' />
      <CoordinateForm />

      {submitted && 'error' in submitted && (
        <Alert
          maxW={'500px'}
          title={submitted.error.code.replaceAll('_', ' ').toLocaleLowerCase()}
          status='info'
          variant='surface'
          colorPalette='orange'
        >
          {submitted.error.message}
        </Alert>
      )}
      <Flex
        paddingX={2}
        paddingY={2}
        bg='blue.subtle'
        borderRadius={'sm'}
        border='1px solid'
        borderColor='blue.muted'
        color='fg.info'
        gap={2}
        mt={'auto'}
        maxW={'650px'}
        align={'center'}
      >
        <Button
          size={'2xs'}
          colorPalette={'blue'}
          cursor='pointer'
          variant='solid'
          flex={'none'}
          onClick={() =>
            setFunFactIndex((currentIndex) =>
              getRandomFunFactIndex(currentIndex)
            )
          }
        >
          <LuSparkles />
          Did You Know
        </Button>
        <Text fontSize={'sm'}>{funFact}</Text>
      </Flex>
    </PageWrapper>
  )
}
