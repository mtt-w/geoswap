import 'maplibre-gl/dist/maplibre-gl.css'

import { ResultMap } from '@/components'
import { Box, Flex, Text, VStack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

export const Results = () => {
  const { state } = useLocation()

  // Memoize coordinate values
  const latLng = useMemo(() => state.coordinates[0], [state.coordinates])
  const lngLat = useMemo(() => state.coordinates[1], [state.coordinates])

  return (
    <>
      {state.coordinates.length > 0 && (
        <Flex gap={4}>
          {latLng && (
            <Flex flex={1}>
              <ResultMap coordinates={latLng} />
              <VStack></VStack>
            </Flex>
          )}
          <Flex flex={1}>
            {lngLat ? (
              <ResultMap coordinates={lngLat} />
            ) : (
              'Only one valid coordinate'
            )}
          </Flex>
        </Flex>
      )}
    </>
  )
}
