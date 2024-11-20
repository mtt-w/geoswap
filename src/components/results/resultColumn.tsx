import { ClipboardCard, ClipboardCardPro } from '@/components/clipboardCard'
import useIsProAccount from '@/hooks/useIsProAccount'
import { degreesToDMS } from '@/utils/degreesToDMS'
import type { Coordinates } from '@/utils/validateCoordinates'
import { Badge, Box, Flex, Text } from '@chakra-ui/react'
import React from 'react'

import { ResultMap } from './resultMap'

type ResultColumnProps = {
  trimValue: string
  coordinates: Coordinates
  format: 'yx' | 'xy'
  color: string
}

const ResultColumn = React.memo(
  ({ trimValue, coordinates, format, color }: ResultColumnProps) => {
    const isPro = useIsProAccount()

    return (
      <>
        <Box>
          <Text textStyle={'sm'} fontWeight={'bold'} color={`${color}.500`}>
            {trimValue}
          </Text>
          <Flex marginTop={'-5px'}>
            <Text textStyle={'lg'} fontWeight={'bold'}>
              as{' '}
              {format === 'xy' ? 'Longitude, Latitude' : 'Latitude, Longitude'}
            </Text>
            <Badge
              colorPalette={color}
              textStyle={'md'}
              paddingBlock={0}
              marginLeft={'auto'}
              fontFamily={'mono'}
              fontWeight={'bold'}
            >
              {format === 'xy' ? 'X,Y' : 'Y,X'}
            </Badge>
          </Flex>
        </Box>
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
          {isPro && (
            <ClipboardCardPro
              label={'Location'}
              value={'Reverse geocoders are expensive :('}
              badge={'Pro'}
              color={'yellow'}
            />
          )}
          <Flex gap={1}>
            <ClipboardCard
              label={format === 'xy' ? 'Longitude' : 'Latitude'}
              badge={format === 'xy' ? 'X' : 'Y'}
              value={
                format === 'xy' ? coordinates.longitude : coordinates.latitude
              }
              color={color}
              borderEndRadius={0}
            />
            <ClipboardCard
              label={format === 'xy' ? 'Latitude' : 'Longitude'}
              badge={format === 'xy' ? 'Y' : 'X'}
              value={
                format === 'xy' ? coordinates.latitude : coordinates.longitude
              }
              color={color}
              borderStartRadius={0}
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
          gap={1}
        >
          <ClipboardCard
            label={'Longitude, Latitude'}
            badge={'X, Y'}
            value={`${coordinates.longitude}, ${coordinates.latitude}`}
            color={color}
            borderBottomRadius={0}
          />
          <ClipboardCard
            label={'Latitude, Longitude'}
            badge={'Y, X'}
            value={`${coordinates.latitude}, ${coordinates.longitude}`}
            color={color}
            borderRadius={0}
          />
          <ClipboardCard
            label={'DMS'}
            badge={'Y, X'}
            value={`${degreesToDMS(coordinates.latitude, 'lat')}, ${degreesToDMS(coordinates.longitude, 'lng')}`}
            color={color}
            borderTopRadius={0}
          />
        </Flex>
      </>
    )
  }
)

export { ResultColumn }
