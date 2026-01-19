import { useState } from 'react'
import useIsProAccount from '@/hooks/useIsProAccount'
import { getFormatLabel, getNormalizedValue } from '@/utils/formatDisplay'
import type { ConversionOutput } from '@/utils/parseUniversal/types'
import { Badge, Box, Button, Flex, Text } from '@chakra-ui/react'

import { ClipboardCard, ClipboardCardPro } from './clipboardCard'
import { ResultMap } from './resultMap'

type ResultColumnProps = {
  inputValue: string
  interpretation: ConversionOutput & { order?: string }
  format: 'yx' | 'xy'
  color: string
}

const ResultColumn = ({
  inputValue,
  interpretation,
  format,
  color
}: ResultColumnProps) => {
  const isPro = useIsProAccount()
  const [isFlipped, setIsFlipped] = useState(false)
  const {
    decimal,
    ddm,
    dms,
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

  return (
    <>
      <Box>
        <Text textStyle={'lg'} fontWeight={'bold'}>
          {getFormatLabel(detectedFormat, format)}
        </Text>
        <Flex marginTop={'-5px'}>
          <Text textStyle={'sm'} fontWeight={'bold'} color={`${color}.500`}>
            {getNormalizedValue(
              interpretation,
              detectedFormat,
              format,
              inputValue
            )}
          </Text>
          <Badge
            colorPalette={color}
            textStyle={'md'}
            paddingBlock={0}
            marginLeft={'auto'}
            fontFamily={'mono'}
            fontWeight={'bold'}
            size={'xs'}
          >
            {format === 'xy' ? 'X,Y' : 'Y,X'}
          </Badge>
        </Flex>
      </Box>
      <ResultMap
        coordinates={{
          latitude: decimal.lat,
          longitude: decimal.lng
        }}
        markerColor={color}
      />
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
          badge={isFlipped ? 'Y X' : 'X Y'}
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
          badge={isFlipped ? 'Y X' : 'X Y'}
          value={
            isFlipped ? `${ddm.lat}, ${ddm.lng}` : `${ddm.lng}, ${ddm.lat}`
          }
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'DMS'}
          badge={isFlipped ? 'Y X' : 'X Y'}
          value={
            isFlipped ? `${dms.lat}, ${dms.lng}` : `${dms.lng}, ${dms.lat}`
          }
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
          badge={'Ham'}
          value={maidenhead}
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'Geohash'}
          badge={'Hash'}
          value={geohash}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'GARS'}
          badge={'GARS'}
          value={gars}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'GEOREF'}
          badge={'GEOREF'}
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
          badge={'XYZ'}
          value={`${ecef.x.toFixed(2)}, ${ecef.y.toFixed(2)}, ${ecef.z.toFixed(2)}`}
          color={color}
          borderBottomRadius={0}
        />
        <ClipboardCard
          label={'GeoJSON'}
          badge={'JSON'}
          value={JSON.stringify(geojson)}
          color={color}
          borderRadius={0}
        />
        <ClipboardCard
          label={'WKT'}
          badge={'WKT'}
          value={wkt}
          color={color}
          borderTopRadius={0}
        />
      </Flex>
    </>
  )
}

export { ResultColumn }
