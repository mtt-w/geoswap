import 'maplibre-gl/dist/maplibre-gl.css'

import { ClipboardCard, ResultMap } from '@/components'
import { Alert } from '@/components/ui'
import type { Coordinates, CoordinatesPair } from '@/utils/validateCoordinates'
import { Badge, Flex, Separator, Text } from '@chakra-ui/react'
import { useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'

type ResultColumnProps = {
  coordinates: Coordinates
  color: string
}

export const Results = () => {
  const { state } = useLocation()
  const stateSubmitted = state.submittedValue as string
  const stateCoords = state.coordinates as CoordinatesPair

  const lngLat = useMemo(() => stateCoords.lngLat, [stateCoords])
  const latLng = useMemo(() => stateCoords.latLng, [stateCoords])

  const ResultColumn = useCallback(
    ({ coordinates, color }: ResultColumnProps) => {
      return (
        <>
          <ResultMap coordinates={coordinates} markerColor={color} />
          <Flex
            border={'1px solid'}
            borderColor={'bg.emphasized'}
            borderRadius={'md'}
            overflow='hidden'
            flexWrap={'wrap'}
          >
            <ClipboardCard
              label={'Location'}
              value={'PRO FEATURE'}
              color={color}
            />
            <Separator size='md' orientation={'horizontal'} />
            <ClipboardCard
              label={'Latitude'}
              badge={'Y'}
              value={coordinates.latitude}
              color={color}
            />
            <Separator size='md' orientation={'vertical'} height='auto' />
            <ClipboardCard
              label={'Longitude'}
              badge={'X'}
              value={coordinates.longitude}
              color={color}
            />
          </Flex>
          <Flex
            flexDirection='column'
            border={'1px solid'}
            borderColor={'bg.emphasized'}
            borderRadius={'md'}
            overflow='hidden'
          >
            <ClipboardCard
              label={'Longitude, Latitude'}
              badge={'X, Y'}
              value={`${coordinates.latitude}, ${coordinates.longitude}`}
              color={color}
            />
            <Separator size='md' />
            <ClipboardCard
              label={'Latitude, Longitude'}
              badge={'Y, X'}
              value={`${coordinates.longitude}, ${coordinates.latitude}`}
              borderYWidth={'0'}
              color={color}
            />
            <Separator size='md' />
            <ClipboardCard
              label={'Degrees° Minutes\' Seconds"'}
              badge={'X'}
              value={`TKTK`}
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
        <Flex gap={4}>
          <Flex flex={1} direction={'column'} gap={2}>
            {lngLat ? (
              <>
                <Flex gap={2}>
                  <Text textStyle={'lg'} fontWeight={'bold'} color={'blue.500'}>
                    {stateSubmitted}
                  </Text>
                  <Text textStyle={'lg'} fontWeight={'bold'}>
                    as Longitude, Latitude
                  </Text>
                  <Badge
                    colorPalette={'blue'}
                    textStyle={'lg'}
                    paddingBlock={0}
                    marginLeft={'auto'}
                  >
                    Y, X
                  </Badge>
                </Flex>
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
                <Flex gap={2}>
                  <Text textStyle={'lg'} fontWeight={'bold'} color={'lime.500'}>
                    {stateSubmitted}
                  </Text>
                  <Text textStyle={'lg'} fontWeight={'bold'}>
                    as Latitude, Longitude
                  </Text>
                  <Badge
                    colorPalette={'lime'}
                    textStyle={'lg'}
                    paddingBlock={0}
                    marginLeft={'auto'}
                  >
                    X, Y
                  </Badge>
                </Flex>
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
