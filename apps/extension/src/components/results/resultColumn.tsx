import { useEffect, useState } from 'react'
import useIsProAccount from '@/hooks/useIsProAccount'
import { getFormatLabel, getNormalizedValue } from '@/utils/formatDisplay'
import {
  defaultOutputFormats,
  type CoordinateOrderPreference,
  type OutputFormatSettings
} from '@/utils/settings'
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
import { formatNumberPrecision } from '@geoswap/core'
import type { ConversionOutput } from '@geoswap/core'

import { ClipboardCard, ClipboardCardPro } from './clipboardCard'
import { ResultMap } from './resultMap'

type ResultColumnProps = {
  inputValue: string
  interpretation: ConversionOutput & { order?: string }
  format: 'yx' | 'xy'
  color: string
  layout?: 'stacked' | 'split'
  outputFormats?: OutputFormatSettings
  preferredCoordinateOrder?: CoordinateOrderPreference
  ecefPrecision?: number
  padDecimals?: boolean
  decimalPrecision?: number
}

const ResultColumn = ({
  inputValue,
  interpretation,
  format,
  color,
  layout = 'stacked',
  outputFormats = defaultOutputFormats,
  preferredCoordinateOrder = 'yx',
  ecefPrecision = 2,
  padDecimals = false,
  decimalPrecision = 6
}: ResultColumnProps) => {
  const isPro = useIsProAccount()
  const [isFlipped, setIsFlipped] = useState(preferredCoordinateOrder === 'yx')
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
    plusCode,
    gars,
    georef,
    geojson,
    wkt,
    detectedFormat
  } = interpretation

  useEffect(() => {
    setIsFlipped(preferredCoordinateOrder === 'yx')
  }, [preferredCoordinateOrder])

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

  const showLatLonFormats =
    outputFormats.decimalDegrees ||
    outputFormats.ddm ||
    outputFormats.packedDdm ||
    outputFormats.dms ||
    outputFormats.packedDms
  const showGridFormats =
    outputFormats.utm || outputFormats.mgrs || outputFormats.usng
  const showLocatorFormats =
    outputFormats.maidenhead ||
    outputFormats.geohash ||
    outputFormats.plusCode ||
    outputFormats.gars ||
    outputFormats.georef
  const showStructuredFormats =
    outputFormats.ecef || outputFormats.geojson || outputFormats.wkt
  const formattedLatitude = formatNumberPrecision(
    decimal.lat,
    decimalPrecision,
    padDecimals
  )
  const formattedLongitude = formatNumberPrecision(
    decimal.lng,
    decimalPrecision,
    padDecimals
  )
  const formattedAltitude =
    decimal.altitude === undefined ? undefined : decimal.altitude.toString()
  const appendAltitude = (value: string) =>
    formattedAltitude === undefined ? value : `${value}, ${formattedAltitude}`

  const header = (
    <Stack gap={0}>
      <Text textStyle={'lg'} fontWeight={'bold'}>
        {getFormatLabel(detectedFormat, format)}
      </Text>
      <Group alignItems={'baseline'} marginTop={-1}>
        <Text
          textStyle={'sm'}
          color={`${color}.500`}
          fontWeight={'bold'}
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
          textStyle={'sm'}
          marginLeft={'auto'}
          fontFamily={'mono'}
          fontWeight={'bold'}
          colorPalette={color}
          paddingBlock={0}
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
        flexDirection={'column'}
        gap={1}
        overflow='hidden'
        padding={1.5}
        background={'bg'}
        border={'1px solid'}
        borderColor={'bg.emphasized'}
        borderRadius={'2xl'}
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
            value={formattedLongitude}
            color={color}
            borderLeftRadius={'xl !important'}
            borderRightRadius={'0 !important'}
          />
          <ClipboardCard
            label={'Latitude'}
            badge={'Y'}
            value={formattedLatitude}
            color={color}
            borderLeftRadius={formattedAltitude ? 0 : '0 !important'}
            borderRightRadius={formattedAltitude ? 0 : 'xl !important'}
          />
          {formattedAltitude !== undefined && (
            <ClipboardCard
              label={'Altitude'}
              badge={'Z'}
              value={formattedAltitude}
              color={color}
              borderLeftRadius={'0 !important'}
              borderRightRadius={'xl'}
            />
          )}
        </Flex>
      </Flex>
      {showLatLonFormats && (
        <Flex
          flexDirection='column'
          gap={1}
          overflow='hidden'
          padding={1.5}
          background={'bg'}
          border={'1px solid'}
          borderColor={'bg.emphasized'}
          borderRadius={'2xl'}
        >
          <Button
            height={'auto'}
            borderRadius={'full'}
            colorPalette={color}
            onClick={() => setIsFlipped(!isFlipped)}
            paddingY={1}
            size='xs'
          >
            Flip Coordinates
          </Button>
          {outputFormats.decimalDegrees && (
            <ClipboardCard
              label={isFlipped ? 'Latitude, Longitude' : 'Longitude, Latitude'}
              badge={isFlipped ? 'Y, X' : 'X, Y'}
              value={
                isFlipped
                  ? appendAltitude(
                      `${formattedLatitude}, ${formattedLongitude}`
                    )
                  : appendAltitude(
                      `${formattedLongitude}, ${formattedLatitude}`
                    )
              }
              color={color}
            />
          )}
          {outputFormats.ddm && (
            <ClipboardCard
              label={'DDM'}
              badge={isFlipped ? 'Y, X' : 'X, Y'}
              value={
                isFlipped
                  ? appendAltitude(`${ddm.lat}, ${ddm.lng}`)
                  : appendAltitude(`${ddm.lng}, ${ddm.lat}`)
              }
              color={color}
            />
          )}
          {outputFormats.packedDdm && (
            <ClipboardCard
              label={'Packed DDM'}
              badge={isFlipped ? 'Y, X' : 'X, Y'}
              value={packedDdmValue}
              color={color}
            />
          )}
          {outputFormats.dms && (
            <ClipboardCard
              label={'DMS'}
              badge={isFlipped ? 'Y, X' : 'X, Y'}
              value={
                isFlipped
                  ? appendAltitude(`${dms.lat}, ${dms.lng}`)
                  : appendAltitude(`${dms.lng}, ${dms.lat}`)
              }
              color={color}
            />
          )}
          {outputFormats.packedDms && (
            <ClipboardCard
              label={'Packed DMS'}
              badge={isFlipped ? 'Y, X' : 'X, Y'}
              value={packedDmsValue}
              color={color}
            />
          )}
        </Flex>
      )}
      {showGridFormats && (
        <Flex
          flexDirection='column'
          gap={1}
          overflow='hidden'
          padding={1.5}
          background={'bg'}
          border={'1px solid'}
          borderColor={'bg.emphasized'}
          borderRadius={'2xl'}
        >
          {outputFormats.utm && (
            <ClipboardCard label={'UTM'} value={utm} color={color} />
          )}
          {outputFormats.mgrs && (
            <ClipboardCard label={'MGRS'} value={mgrs} color={color} />
          )}
          {outputFormats.usng && (
            <ClipboardCard label={'USNG'} value={usng} color={color} />
          )}
        </Flex>
      )}
      {showLocatorFormats && (
        <Flex
          flexDirection='column'
          gap={1}
          overflow='hidden'
          padding={1.5}
          background={'bg'}
          border={'1px solid'}
          borderColor={'bg.emphasized'}
          borderRadius={'2xl'}
        >
          {outputFormats.maidenhead && (
            <ClipboardCard
              label={'Maidenhead'}
              value={maidenhead}
              color={color}
            />
          )}
          {outputFormats.geohash && (
            <ClipboardCard label={'Geohash'} value={geohash} color={color} />
          )}
          {outputFormats.plusCode && (
            <ClipboardCard label={'Plus Code'} value={plusCode} color={color} />
          )}
          {outputFormats.gars && (
            <ClipboardCard label={'GARS'} value={gars} color={color} />
          )}
          {outputFormats.georef && (
            <ClipboardCard label={'GEOREF'} value={georef} color={color} />
          )}
        </Flex>
      )}
      {showStructuredFormats && (
        <Flex
          flexDirection='column'
          gap={1}
          overflow='hidden'
          padding={1.5}
          background={'bg'}
          border={'1px solid'}
          borderColor={'bg.emphasized'}
          borderRadius={'2xl'}
        >
          {outputFormats.ecef && (
            <ClipboardCard
              label={'ECEF'}
              badge={'X, Y, Z'}
              value={`${formatNumberPrecision(ecef.x, ecefPrecision, padDecimals)}, ${formatNumberPrecision(ecef.y, ecefPrecision, padDecimals)}, ${formatNumberPrecision(ecef.z, ecefPrecision, padDecimals)}`}
              color={color}
            />
          )}
          {outputFormats.geojson && (
            <ClipboardCard
              label={'GeoJSON'}
              value={JSON.stringify(geojson)}
              color={color}
            />
          )}
          {outputFormats.wkt && (
            <ClipboardCard label={'WKT'} value={wkt} color={color} />
          )}
        </Flex>
      )}
    </>
  )

  if (layout === 'split') {
    return (
      <Stack direction='row' gap={2} width={'full'}>
        <Stack
          position={'sticky'}
          top={70}
          direction='column'
          alignSelf={'flex-start'}
          gap={2}
          width={'50%'}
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
