import 'maplibre-gl/dist/maplibre-gl.css'

import { ClipboardCard, ClipboardCardPro } from '@/components'
import { ResultMap } from '@/components/resultMap'
import { Alert } from '@/components/ui'
import { degreesToDMS } from '@/utils/degreesToDMS'
import type { Coordinates, CoordinatesPair } from '@/utils/validateCoordinates'
import { Badge, Box, Flex, Separator, Text } from '@chakra-ui/react'
import React, { useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'

import { useStorage } from '@plasmohq/storage/hook'

type ResultColumnProps = {
  coordinates: Coordinates
  color: string
}

export const Results = () => {
  // const [inputValue] = useStorage<string>('inputValue')
  // const [submittedTrimValue] = useStorage<string>('submittedTrimValue')
  // const [coordinates] = useStorage<CoordinatesPair>('coordinates')
  // console.log({ inputValue })
  // const lngLat = useMemo(() => coordinates.lngLat, [coordinates])
  // const latLng = useMemo(() => coordinates.latLng, [coordinates])
  // console.log({ submittedTrimValue })

  const { state } = useLocation()
  const stateSubmitted = state.submittedTrimValue as string
  const stateCoords = state.coordinates as CoordinatesPair

  const lngLat = useMemo(() => stateCoords.lngLat, [stateCoords])
  const latLng = useMemo(() => stateCoords.latLng, [stateCoords])

  const ResultColumn = useCallback(
    ({ coordinates, color }: ResultColumnProps) => {
      return (
        <>
          <ResultMap coordinates={coordinates} markerColor={color} />
          <Flex
            direction={'column'}
            border={'1px solid'}
            borderColor={'bg.emphasized'}
            background={'bg'}
            borderRadius={'2xl'}
            padding={1.5}
            overflow='hidden'
            gap={1}
          >
            <ClipboardCardPro
              label={'Location'}
              value={'Reverse geocoders are expensive :('}
              badge={'Pro'}
              color={'yellow'}
            />
            <Flex gap={1.5}>
              <ClipboardCard
                label={'Latitude'}
                badge={'Y'}
                value={coordinates.latitude}
                color={color}
              />
              <ClipboardCard
                label={'Longitude'}
                badge={'X'}
                value={coordinates.longitude}
                color={color}
              />
            </Flex>
          </Flex>
          <Flex
            flexDirection='column'
            border={'1px solid'}
            borderColor={'bg.emphasized'}
            background={'bg'}
            borderRadius={'2xl'}
            padding={1.5}
            overflow='hidden'
            gap={1.5}
          >
            <ClipboardCard
              label={'Longitude, Latitude'}
              badge={'X, Y'}
              value={`${coordinates.latitude}, ${coordinates.longitude}`}
              color={color}
            />
            <ClipboardCard
              label={'Latitude, Longitude'}
              badge={'Y, X'}
              value={`${coordinates.longitude}, ${coordinates.latitude}`}
              color={color}
            />
            <ClipboardCard
              label={'DMS'}
              badge={'Y, X'}
              value={`${degreesToDMS(coordinates.latitude, 'lat')}, ${degreesToDMS(coordinates.longitude, 'lng')}`}
              color={color}
            />
          </Flex>
        </>
      )
    },
    []
  )

  return (
    <>
      {stateCoords && (
        <Flex gap={3}>
          <Flex flex={1} direction={'column'} gap={2}>
            {lngLat ? (
              <>
                <Box>
                  <Text textStyle={'sm'} fontWeight={'bold'} color={'blue.500'}>
                    {stateSubmitted}
                  </Text>
                  <Flex marginTop={'-5px'}>
                    <Text textStyle={'lg'} fontWeight={'bold'}>
                      as Longitude, Latitude
                    </Text>
                    <Badge
                      colorPalette={'blue'}
                      textStyle={'md'}
                      paddingBlock={0}
                      marginLeft={'auto'}
                      fontFamily={'mono'}
                      fontWeight={'bold'}
                    >
                      Y,X
                    </Badge>
                  </Flex>
                </Box>
                <ResultColumn coordinates={lngLat} color='blue' />
              </>
            ) : (
              <Alert
                title={`${stateSubmitted} as Longitude, Latitude is invalid`}
              >
                Latitude ranges between -90° and 90°. Longitude between -180°
                and 180°.
              </Alert>
            )}
          </Flex>
          <Flex flex={1} direction={'column'} gap={2}>
            {latLng ? (
              <>
                <Box>
                  <Text textStyle={'sm'} fontWeight={'bold'} color={'lime.500'}>
                    {stateSubmitted}
                  </Text>
                  <Flex marginTop={'-5px'}>
                    <Text textStyle={'lg'} fontWeight={'bold'}>
                      as Latitude, Longitude
                    </Text>
                    <Badge
                      colorPalette={'lime'}
                      textStyle={'md'}
                      paddingBlock={0}
                      marginLeft={'auto'}
                      fontFamily={'mono'}
                      fontWeight={'bold'}
                    >
                      X,Y
                    </Badge>
                  </Flex>
                </Box>
                <ResultColumn coordinates={latLng} color='lime' />
              </>
            ) : (
              <Alert
                title={`${stateSubmitted} as Latitude, Longitude is invalid`}
                status={'warning'}
                variant='surface'
              >
                Latitude ranges between -90° and 90°. Longitude between -180°
                and 180°.
              </Alert>
            )}
          </Flex>
        </Flex>
      )}
    </>
  )
}
