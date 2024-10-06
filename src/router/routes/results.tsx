import 'maplibre-gl/dist/maplibre-gl.css'

import { ResultMap } from '@/components'
import { Box, Flex, Text, VStack } from '@chakra-ui/react'
import { useLocation } from 'react-router-dom'

export const Results = () => {
  const { state } = useLocation()

  const latLng = state.coordinates[0]
  const lngLat = state.coordinates[1]

  return (
    <>
      <Text textStyle={'2xl'}>Results page</Text>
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
