import { useState } from 'react'
import {
  Box,
  Button,
  Flex,
  Grid,
  Icon,
  Input,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import {
  LuBuilding2,
  LuCircleAlert,
  LuCircleCheck,
  LuGitCompareArrows,
  LuLocate,
  LuMapPin,
  LuWaves
} from 'react-icons/lu'

import { demoPresets, type DemoPoint, type DemoPreset } from './data'
import { MapPanel } from './mapPanel'
import {
  AxisChip,
  ClipboardCard,
  FmtTag,
  lineStrongColor,
  nestedColor,
  raisedColor,
  sunkenColor,
  ValueGroup
} from './primitives'

const normalize = (value: string) =>
  value.toLowerCase().replace(/[\s'"°′″,]/g, '')

const InputBar = ({
  initialValue,
  detected,
  onSubmit
}: {
  initialValue: string
  detected: string
  onSubmit: (value: string) => void
}) => {
  const [raw, setRaw] = useState(initialValue)
  return (
    <Flex
      as='form'
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(raw)
      }}
      alignItems='stretch'
      gap={2}
      background={sunkenColor}
      border='1px solid'
      borderColor={lineStrongColor}
      rounded='md'
      padding={1.5}
    >
      <Icon
        as={LuLocate}
        alignSelf='center'
        marginLeft={2}
        color='fg.subtle'
        boxSize={4}
      />
      <Input
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        spellCheck='false'
        placeholder='Paste a coordinate…'
        variant='flushed'
        borderBottomWidth={0}
        fontFamily='mono'
        fontWeight='bold'
        fontSize='sm'
        flex={1}
        minWidth={0}
      />
      <Flex alignItems='center' paddingRight={0.5}>
        <FmtTag>{detected}</FmtTag>
      </Flex>
      <Button type='submit' colorPalette='blue' size='sm' rounded='md'>
        Convert
      </Button>
    </Flex>
  )
}

const StatusStrip = ({ preset }: { preset: DemoPreset }) => (
  <Flex alignItems='center' gap={2.5} flexWrap='wrap' fontSize='xs'>
    <Flex
      alignItems='center'
      gap={1.5}
      color={preset.valid ? 'blue.fg' : 'orange.fg'}
      fontWeight='semibold'
    >
      <Icon as={preset.valid ? LuCircleCheck : LuCircleAlert} boxSize={3.5} />
      {preset.valid ? 'Valid coordinate' : 'Invalid'}
    </Flex>
    <Span color='fg.subtle'>·</Span>
    <Text color='fg.muted'>
      Detected <Span fontWeight='bold'>{preset.detected}</Span>
    </Text>
    <Span color='fg.subtle'>·</Span>
    <Text color='fg.muted'>{preset.note}</Text>
  </Flex>
)

const PlaceRow = ({ place }: { place: string }) => (
  <Flex
    alignItems='center'
    gap={2}
    paddingX={3}
    paddingY={2.5}
    background={nestedColor}
    border='1px solid'
    borderColor='border'
    rounded='md'
  >
    <Icon as={LuMapPin} color='blue.solid' boxSize={4} />
    <Box minWidth={0}>
      <Text
        fontSize='10px'
        fontFamily='mono'
        letterSpacing='0.1em'
        textTransform='uppercase'
        color='fg.subtle'
      >
        Reverse geocoded
      </Text>
      <Text fontSize='sm' fontWeight='semibold' truncate>
        {place}
      </Text>
    </Box>
  </Flex>
)

const MetaStrip = () => (
  <SimpleGrid columns={3} gap={2}>
    {[
      ['Datum', 'WGS 84'],
      ['Precision', '6 places'],
      ['Altitude', '—']
    ].map(([label, value]) => (
      <Box
        key={label}
        background={nestedColor}
        border='1px solid'
        borderColor='border'
        rounded='md'
        paddingX={2.5}
        paddingY={2}
      >
        <Text
          fontSize='9px'
          fontFamily='mono'
          letterSpacing='0.1em'
          textTransform='uppercase'
          color='fg.subtle'
        >
          {label}
        </Text>
        <Text fontFamily='mono' fontSize='xs' fontWeight='bold' marginTop={0.5}>
          {value}
        </Text>
      </Box>
    ))}
  </SimpleGrid>
)

const SingleResult = ({
  point,
  maxRows
}: {
  point: DemoPoint
  maxRows?: number
}) => {
  const rows = maxRows ? point.rows.slice(0, maxRows) : point.rows
  return (
    <Grid
      templateColumns={{ base: '1fr', md: 'minmax(0,1fr) minmax(0,1.05fr)' }}
      gap={3.5}
    >
      <Flex flexDirection='column' gap={2.5}>
        <MapPanel lat={point.lat} lng={point.lng} height={200} zoom={11} />
        <PlaceRow place={point.place} />
        <MetaStrip />
      </Flex>
      <Box>
        <Flex alignItems='center' gap={2} marginBottom={2}>
          <Text
            fontSize='xs'
            fontFamily='mono'
            letterSpacing='0.08em'
            textTransform='uppercase'
            color='fg.subtle'
          >
            Converted
          </Text>
          <AxisChip kind='xy' />
        </Flex>
        <ValueGroup>
          {rows.map((row) => (
            <ClipboardCard
              key={row.abbr}
              label={row.label}
              abbr={row.abbr}
              value={row.value}
            />
          ))}
        </ValueGroup>
        {maxRows && point.rows.length > maxRows && (
          <Text marginTop={2} fontSize='xs' color='fg.subtle' fontFamily='mono'>
            + {point.rows.length - maxRows} more formats
          </Text>
        )}
      </Box>
    </Grid>
  )
}

const ReadingColumn = ({
  point,
  color,
  axis,
  heading
}: {
  point: DemoPoint
  color: 'blue' | 'lime'
  axis: 'xy' | 'yx'
  heading: string
}) => (
  <Flex flexDirection='column' gap={2.5} minWidth={0}>
    <Flex alignItems='center' gap={2}>
      <AxisChip kind={axis} />
      <Text fontSize='xs' fontWeight='semibold' color={`${color}.fg`}>
        {heading}
      </Text>
    </Flex>
    <MapPanel
      lat={point.lat}
      lng={point.lng}
      color={color}
      height={150}
      zoom={point.lat < -50 ? 3 : 10}
    />
    <Flex alignItems='center' gap={2} fontSize='xs' color='fg.muted'>
      <Icon as={LuMapPin} color={`${color}.solid`} boxSize={3.5} />
      <Text truncate>{point.place}</Text>
    </Flex>
    <ValueGroup>
      {point.rows.slice(0, 3).map((row) => (
        <ClipboardCard
          key={row.abbr}
          label={row.label}
          abbr={row.abbr}
          value={row.value}
          color={color}
        />
      ))}
    </ValueGroup>
  </Flex>
)

const AmbiguousResult = ({ preset }: { preset: DemoPreset }) => (
  <Flex flexDirection='column' gap={3.5}>
    <Flex
      gap={2.5}
      alignItems='flex-start'
      paddingX={3.5}
      paddingY={3}
      background='orange.subtle'
      border='1px solid'
      borderColor='orange.emphasized'
      rounded='md'
    >
      <Icon
        as={LuGitCompareArrows}
        color='orange.fg'
        boxSize={4.5}
        marginTop={0.5}
      />
      <Box>
        <Text fontWeight='bold' fontSize='sm'>
          This coordinate could be read two ways
        </Text>
        <Text fontSize='xs' color='fg.muted' marginTop={0.5}>
          {preset.note} GeoSwap shows both so you can choose the right one.
        </Text>
      </Box>
    </Flex>
    <SimpleGrid columns={{ base: 1, md: 2 }} gap={3.5}>
      <ReadingColumn
        point={preset.primary}
        color='lime'
        axis='yx'
        heading='First value as latitude'
      />
      {preset.alternate && (
        <ReadingColumn
          point={preset.alternate}
          color='blue'
          axis='xy'
          heading='First value as longitude'
        />
      )}
    </SimpleGrid>
  </Flex>
)

// Ambiguity reading icons, shown beside each interpretation in the bento.
export const readingIcons = { land: LuBuilding2, ocean: LuWaves }

export interface ConverterPanelProps {
  preset: DemoPreset
  maxRows?: number
  onPresetMatch?: (index: number) => void
}

// Pre-canned demo converter. Submitting an input that matches one of the
// known presets switches to it; results never recompute from free text.
const ConverterPanel = ({
  preset,
  maxRows,
  onPresetMatch
}: ConverterPanelProps) => {
  const handleSubmit = (value: string) => {
    const match = demoPresets.findIndex(
      (p) => normalize(p.raw) === normalize(value)
    )
    if (match >= 0) onPresetMatch?.(match)
  }
  return (
    <Flex
      flexDirection='column'
      gap={3.5}
      width='full'
      background={raisedColor}
      border='1px solid'
      borderColor='border'
      rounded='lg'
      padding={{ base: 4, md: 5 }}
      boxShadow='sm'
      textAlign='left'
    >
      <InputBar
        initialValue={preset.raw}
        detected={preset.detected}
        onSubmit={handleSubmit}
      />
      <StatusStrip preset={preset} />
      {preset.ambiguous ? (
        <AmbiguousResult preset={preset} />
      ) : (
        <SingleResult point={preset.primary} maxRows={maxRows} />
      )}
    </Flex>
  )
}

export { ConverterPanel }
