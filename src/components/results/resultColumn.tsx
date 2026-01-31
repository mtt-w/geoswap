import { useEffect, useState } from 'react'
import useIsProAccount from '@/hooks/useIsProAccount'
import { getFormatLabel, getNormalizedValue } from '@/utils/formatDisplay'
import type { ConversionOutput } from '@/utils/parseUniversal/types'
import {
  Badge,
  Box,
  Button,
  Flex,
  Group,
  SimpleGrid,
  Stack,
  Text
} from '@chakra-ui/react'

import { ClipboardCard, ClipboardCardPro } from './clipboardCard'
import { ResultMap } from './resultMap'

type ResultColumnProps = {
  inputValue: string
  interpretation: ConversionOutput & { order?: string }
  format: 'yx' | 'xy'
  color: string
  layout?: 'stacked' | 'split'
}

const ResultColumn = ({
  inputValue,
  interpretation,
  format,
  color,
  layout = 'stacked'
}: ResultColumnProps) => {
  const isPro = useIsProAccount()
  const [isFlipped, setIsFlipped] = useState(format === 'yx')
  const {
    decimal,
    ddm,
    dms,
    packedDdm,
    packedDms,
    utm,
    mgrs,
    usng,
    maidenhead,
    ecef,
    geohash,
    gars,
    georef,
    geojson,
    wkt,
    detectedFormat
  } = interpretation

  useEffect(() => {
    setIsFlipped(format === 'yx')
  }, [format])

  const splitPacked = (value?: string | null) => {
    if (!value) return null
    const match = value.match(/^(.*?[NS])\s*(.*?[EW])$/i)
    if (!match) return null
    return { lat: match[1], lng: match[2] }
  }

  const packedDdmParts = splitPacked(packedDdm)
  const packedDmsParts = splitPacked(packedDms)

  const packedDdmValue = packedDdmParts
    ? isFlipped
      ? `${packedDdmParts.lat}${packedDdmParts.lng}`
      : `${packedDdmParts.lng}${packedDdmParts.lat}`
    : packedDdm
  const packedDmsValue = packedDmsParts
    ? isFlipped
      ? `${packedDmsParts.lat}${packedDmsParts.lng}`
      : `${packedDmsParts.lng}${packedDmsParts.lat}`
    : packedDms

  const header = (
    <Stack gap={0}>
      <Text textStyle={'lg'} fontWeight={'bold'}>
        {getFormatLabel(detectedFormat, format)}
      </Text>
      <Group marginTop={-1} alignItems={'baseline'}>
        <Text
          textStyle={'sm'}
          fontWeight={'bold'}
          color={`${color}.500`}
          truncate
        >
          {getNormalizedValue(
            interpretation,
            detectedFormat,
            format,
            inputValue
          )}
        </Text>
        <Badge
          colorPalette={color}
          textStyle={'sm'}
          paddingBlock={0}
          marginLeft={'auto'}
          fontFamily={'mono'}
          fontWeight={'bold'}
          size={'xs'}
        >
          {format === 'xy' ? 'X,Y' : 'Y,X'}
        </Badge>
      </Group>
    </Stack>
  )

  const map = (
    <ResultMap
      coordinates={{
        latitude: decimal.lat,
        longitude: decimal.lng
      }}
      markerColor={color}
      height={layout === 'split' ? '460px' : undefined}
    />
  )

  const cards = (
    <>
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
            label={'Longitude'}
            badge={'X'}
            value={decimal.lng}
            color={color}
            borderEndRadius={0}
          />
          <ClipboardCard
            label={'Latitude'}
            badge={'Y'}
            value={decimal.lat}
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
        <Button
          colorPalette={color}
          size='xs'
          paddingY={1}
          height={'auto'}
          borderRadius={'full'}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          Flip Coordinates
        </Button>
        <ClipboardCard
          label={isFlipped ? 'Latitude, Longitude' : 'Longitude, Latitude'}
          badge={isFlipped ? 'Y, X' : 'X, Y'}
          value={
            isFlipped
              ? `${decimal.lat}, ${decimal.lng}`
              : `${decimal.lng}, ${decimal.lat}`
          }
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'DDM'}
          badge={isFlipped ? 'Y, X' : 'X, Y'}
          value={
            isFlipped ? `${ddm.lat}, ${ddm.lng}` : `${ddm.lng}, ${ddm.lat}`
          }
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'Packed DDM'}
          badge={isFlipped ? 'Y, X' : 'X, Y'}
          value={packedDdmValue}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'DMS'}
          badge={isFlipped ? 'Y, X' : 'X, Y'}
          value={
            isFlipped ? `${dms.lat}, ${dms.lng}` : `${dms.lng}, ${dms.lat}`
          }
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'Packed DMS'}
          badge={isFlipped ? 'Y, X' : 'X, Y'}
          value={packedDmsValue}
          color={color}
          borderTopRadius={0}
        />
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
          label={'UTM'}
          value={utm}
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'MGRS'}
          value={mgrs}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'USNG'}
          value={usng}
          color={color}
          borderTopRadius={0}
        />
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
          label={'Maidenhead'}
          value={maidenhead}
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'Geohash'}
          value={geohash}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'GARS'}
          value={gars}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'GEOREF'}
          value={georef}
          color={color}
          borderTopRadius={0}
        />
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
          label={'ECEF'}
          badge={'X, Y, Z'}
          value={`${ecef.x.toFixed(2)}, ${ecef.y.toFixed(2)}, ${ecef.z.toFixed(2)}`}
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'GeoJSON'}
          value={JSON.stringify(geojson)}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'WKT'}
          value={wkt}
          color={color}
          borderTopRadius={0}
        />
      </Flex>
    </>
  )

  if (layout === 'split') {
    return (
      <Stack direction='row' gap={2}>
        <Stack
          position={'sticky'}
          top={70}
          direction='column'
          gap={2}
          width={'50%'}
          alignSelf={'flex-start'}
        >
          {header}
          {map}
        </Stack>
        <Stack direction='column' gap={2} width={'50%'}>
          {cards}
        </Stack>
      </Stack>
    )
  }

  return (
    <Stack direction='column' gap={2}>
      {header}
      {map}
      {cards}
    </Stack>
  )
}

export { ResultColumn }
