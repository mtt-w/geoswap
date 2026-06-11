import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  createListCollection,
  Flex,
  Grid,
  Icon,
  Input,
  InputGroup,
  Portal,
  Select,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import {
  detectFormat,
  formatNumberPrecision,
  parseUniversal
} from '@geoswap/core'
import type {
  ConversionOutput,
  CoordinateFormat,
  ParseError,
  ParseResult
} from '@geoswap/core'
import { useForm } from '@tanstack/react-form'
import {
  LuBuilding2,
  LuCircleAlert,
  LuCircleCheck,
  LuGitCompareArrows,
  LuLocate,
  LuMapPin,
  LuWaves
} from 'react-icons/lu'

import { demoPresets, philly, southernOcean, type DemoPreset } from './data'
import { MapPanel } from './mapPanel'
import {
  AxisChip,
  ClipboardCard,
  lineStrongColor,
  nestedColor,
  raisedColor,
  sunkenColor,
  ValueGroup
} from './primitives'

const normalize = (value: string) =>
  value.toLowerCase().replace(/[\s'"°′″,]/g, '')

const formatLabels: Record<CoordinateFormat, string> = {
  DD: 'Decimal Degrees',
  DDM: 'Deg Dec Min',
  DMS: 'Deg Min Sec',
  DDM_PACKED: 'Packed DDM',
  DMS_PACKED: 'Packed DMS',
  UTM: 'UTM',
  MGRS: 'MGRS',
  USNG: 'USNG',
  Maidenhead: 'Maidenhead',
  ECEF: 'ECEF',
  Geohash: 'Geohash',
  PlusCode: 'Plus Code',
  GARS: 'GARS',
  GEOREF: 'GEOREF',
  GeoJSON: 'GeoJSON',
  WKT: 'WKT',
  Unknown: 'Unknown'
}

const formatOptions = createListCollection({
  items: (Object.keys(formatLabels) as CoordinateFormat[])
    .filter((format) => format !== 'Unknown')
    .map((format) => ({ label: formatLabels[format], value: format }))
})

// Supported output notations as copyable rows, ordered like the marketing copy.
const buildRows = (output: ConversionOutput) => {
  const lat = formatNumberPrecision(output.decimal.lat, 6, false)
  const lng = formatNumberPrecision(output.decimal.lng, 6, false)
  const altitude = output.decimal.altitude
  const withAltitude = (value: string) =>
    altitude === undefined ? value : `${value}, ${altitude}`
  const ecef = [output.ecef.x, output.ecef.y, output.ecef.z]
    .map((axis) => formatNumberPrecision(axis, 2, false))
    .join(', ')
  return [
    {
      label: 'Decimal Degrees',
      abbr: 'DD',
      value: withAltitude(`${lat}, ${lng}`)
    },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `${output.dms.lat}, ${output.dms.lng}`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `${output.ddm.lat}, ${output.ddm.lng}`
    },
    { label: 'UTM', abbr: 'UTM', value: output.utm },
    { label: 'MGRS', abbr: 'MGRS', value: output.mgrs },
    { label: 'USNG', abbr: 'USNG', value: output.usng },
    { label: 'Plus Code', abbr: 'PLUS', value: output.plusCode },
    { label: 'ECEF', abbr: 'ECEF', value: ecef },
    { label: 'Maidenhead', abbr: 'GRID', value: output.maidenhead },
    { label: 'Geohash', abbr: 'GEO', value: output.geohash },
    { label: 'GARS', abbr: 'GARS', value: output.gars },
    { label: 'GEOREF', abbr: 'GEOREF', value: output.georef },
    { label: 'Packed DDM', abbr: 'PDDM', value: output.packedDdm },
    { label: 'Packed DMS', abbr: 'PDMS', value: output.packedDms },
    { label: 'WKT', abbr: 'WKT', value: output.wkt },
    { label: 'GeoJSON', abbr: 'JSON', value: JSON.stringify(output.geojson) }
  ]
}

// The landing page has no reverse geocoder (that's Pro), so place names only
// appear for the demo points we know about.
const placeFor = (lat: number, lng: number) =>
  [philly, southernOcean].find(
    (point) =>
      Math.abs(point.lat - lat) < 0.005 && Math.abs(point.lng - lng) < 0.005
  )?.place

interface Submission {
  result: ParseResult
  fallback?: { selected: CoordinateFormat; detected: CoordinateFormat }
}

// Mirrors the extension's submit flow: honor the selected format, but fall
// back to auto-detection when the override fails to parse.
const parseWithFallback = (
  input: string,
  selected: CoordinateFormat
): Submission => {
  const result = parseUniversal(
    input,
    selected !== 'Unknown' ? { overrideFormat: selected } : undefined
  )
  if ('error' in result && selected !== 'Unknown') {
    const autoDetected = parseUniversal(input)
    if (!('error' in autoDetected)) {
      return {
        result: autoDetected,
        fallback: { selected, detected: autoDetected.detectedFormat }
      }
    }
  }
  return { result }
}

const axisFor = (order: ConversionOutput['order']) =>
  order === 'lng,lat' ? 'xy' : order === 'lat,lng' ? 'yx' : undefined

const InputBar = ({
  value,
  onChange,
  selectedFormat,
  onFormatChange,
  onSubmit
}: {
  value: string
  onChange: (value: string) => void
  selectedFormat: CoordinateFormat
  onFormatChange: (format: CoordinateFormat) => void
  onSubmit: () => void
}) => (
  <Flex
    as='form'
    onSubmit={(e) => {
      e.preventDefault()
      onSubmit()
    }}
    alignItems='center'
    gap={2}
    rounded='md'
    bg={'bg.muted'}
    border='1px solid {colors.border}'
    paddingInlineEnd={1}
    _focusWithin={{
      borderColor: 'blue.border'
    }}
  >
    <InputGroup
      flex={1}
      minWidth={0}
      startElement={<Icon as={LuLocate} color='fg.subtle' boxSize={4} />}
      startElementProps={{ color: 'fg.subtle' }}
      endElement={
        <Select.Root
          collection={formatOptions}
          size='xs'
          width='auto'
          value={selectedFormat !== 'Unknown' ? [selectedFormat] : []}
          onValueChange={(e) => onFormatChange(e.value[0] as CoordinateFormat)}
          positioning={{ placement: 'bottom-end' }}
        >
          <Select.Control>
            <Select.Trigger rounded='md' background={raisedColor}>
              <Select.ValueText
                placeholder='Format'
                fontFamily='mono'
                fontWeight='bold'
              />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Select.Positioner>
              <Select.Content>
                {formatOptions.items.map((format) => (
                  <Select.Item item={format} key={format.value}>
                    {format.label}
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Positioner>
          </Portal>
        </Select.Root>
      }
      endElementProps={{ width: 'auto', paddingInlineEnd: 1 }}
    >
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck='false'
        placeholder='Paste a coordinate…'
        fontFamily='mono'
        fontWeight='bold'
        paddingEnd='128px'
        aria-label='Coordinate input'
        border='none'
        focusRing={'none'}
      />
    </InputGroup>
    <Button
      type='submit'
      colorPalette='blue'
      size='xs'
      disabled={!value.trim()}
      focusRing='inside'
    >
      Convert
    </Button>
  </Flex>
)

const StatusStrip = ({ submission }: { submission: Submission }) => {
  const { result, fallback } = submission
  const isError = 'error' in result
  const detected = isError ? 'Unknown' : formatLabels[result.detectedFormat]
  const note = isError
    ? result.error.message
    : 'interpretations' in result
      ? 'Both orderings are in range. GeoSwap shows both so you choose.'
      : result.order === 'lat,lng'
        ? 'Read as Latitude, Longitude.'
        : result.order === 'lng,lat'
          ? 'Read as Longitude, Latitude.'
          : 'Single grid reference; latitude/longitude order does not apply.'
  return (
    <Flex alignItems='center' gap={2.5} flexWrap='wrap' fontSize='xs'>
      <Flex
        alignItems='center'
        gap={1.5}
        color={isError ? 'orange.fg' : 'blue.fg'}
        fontWeight='semibold'
      >
        <Icon as={isError ? LuCircleAlert : LuCircleCheck} boxSize={3.5} />
        {isError ? 'Invalid' : 'Valid coordinate'}
      </Flex>
      <Span color='fg.subtle'>·</Span>
      <Text color='fg.muted'>
        Detected <Span fontWeight='bold'>{detected}</Span>
      </Text>
      <Span color='fg.subtle'>·</Span>
      <Text color='fg.muted'>{note}</Text>
      {fallback && (
        <>
          <Span color='fg.subtle'>·</Span>
          <Text color='orange.fg'>
            Couldn&apos;t parse as {formatLabels[fallback.selected]} — fell back
            to {formatLabels[fallback.detected]}.
          </Text>
        </>
      )}
    </Flex>
  )
}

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

const MetaStrip = ({ altitude }: { altitude?: number }) => (
  <SimpleGrid columns={3} gap={2}>
    {[
      ['Datum', 'WGS 84'],
      ['Precision', '6 places'],
      ['Altitude', altitude === undefined ? '—' : `${altitude} m`]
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
  output,
  maxRows
}: {
  output: ConversionOutput
  maxRows?: number
}) => {
  const allRows = buildRows(output)
  const rows = maxRows ? allRows.slice(0, maxRows) : allRows
  const place = placeFor(output.decimal.lat, output.decimal.lng)
  const axis = axisFor(output.order)
  return (
    <Grid
      templateColumns={{ base: '1fr', md: 'minmax(0,1fr) minmax(0,1.05fr)' }}
      gap={3.5}
    >
      <Flex flexDirection='column' gap={2.5}>
        <MapPanel
          lat={output.decimal.lat}
          lng={output.decimal.lng}
          height={200}
          zoom={11}
        />
        {place && <PlaceRow place={place} />}
        <MetaStrip altitude={output.decimal.altitude} />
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
          {axis && <AxisChip kind={axis} />}
        </Flex>
        <ValueGroup>
          {rows.map((row) => (
            <ClipboardCard
              key={row.abbr}
              label={row.label}
              badge={row.abbr}
              value={row.value}
            />
          ))}
        </ValueGroup>
        {maxRows && allRows.length > maxRows && (
          <Text marginTop={2} fontSize='xs' color='fg.subtle' fontFamily='mono'>
            + {allRows.length - maxRows} more formats
          </Text>
        )}
      </Box>
    </Grid>
  )
}

const ReadingColumn = ({
  output,
  color,
  axis,
  heading
}: {
  output: ConversionOutput
  color: 'blue' | 'lime'
  axis: 'xy' | 'yx'
  heading: string
}) => {
  const { lat, lng } = output.decimal
  const place = placeFor(lat, lng)
  return (
    <Flex flexDirection='column' gap={2.5} minWidth={0}>
      <Flex alignItems='center' gap={2}>
        <AxisChip kind={axis} />
        <Text fontSize='xs' fontWeight='semibold' color={`${color}.fg`}>
          {heading}
        </Text>
      </Flex>
      <MapPanel
        lat={lat}
        lng={lng}
        color={color}
        height={150}
        zoom={lat < -50 ? 3 : 10}
      />
      <Flex alignItems='center' gap={2} fontSize='xs' color='fg.muted'>
        <Icon as={LuMapPin} color={`${color}.solid`} boxSize={3.5} />
        <Text truncate>{place ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`}</Text>
      </Flex>
      <ValueGroup>
        {buildRows(output)
          .slice(0, 3)
          .map((row) => (
            <ClipboardCard
              key={row.abbr}
              label={row.label}
              badge={row.abbr}
              value={row.value}
              color={color}
            />
          ))}
      </ValueGroup>
    </Flex>
  )
}

const AmbiguousResult = ({
  interpretations
}: {
  interpretations: [ConversionOutput, ConversionOutput]
}) => {
  const [latLng, lngLat] = interpretations
  return (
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
            Both orderings are in range. GeoSwap shows both so you can choose
            the right one.
          </Text>
        </Box>
      </Flex>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={3.5}>
        <ReadingColumn
          output={latLng}
          color='lime'
          axis='yx'
          heading='First value as latitude'
        />
        <ReadingColumn
          output={lngLat}
          color='blue'
          axis='xy'
          heading='First value as longitude'
        />
      </SimpleGrid>
    </Flex>
  )
}

const ErrorResult = ({ error }: { error: ParseError }) => (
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
    <Icon as={LuCircleAlert} color='orange.fg' boxSize={4.5} marginTop={0.5} />
    <Box>
      <Text fontWeight='bold' fontSize='sm'>
        Couldn&apos;t parse that coordinate
      </Text>
      <Text fontSize='xs' color='fg.muted' marginTop={0.5}>
        {error.message}
      </Text>
    </Box>
  </Flex>
)

// Ambiguity reading icons, shown beside each interpretation in the bento.
export const readingIcons = { land: LuBuilding2, ocean: LuWaves }

export interface ConverterPanelProps {
  preset: DemoPreset
  maxRows?: number
  onPresetMatch?: (index: number) => void
}

// Live converter backed by @geoswap/core — the same parsing the extension
// uses. Presets seed the input; any free-text coordinate converts for real.
const ConverterPanel = ({
  preset,
  maxRows,
  onPresetMatch
}: ConverterPanelProps) => {
  const [selectedFormat, setSelectedFormat] = useState<CoordinateFormat>(() =>
    detectFormat(preset.raw)
  )
  const [submission, setSubmission] = useState<Submission>(() =>
    parseWithFallback(preset.raw, 'Unknown')
  )

  const form = useForm({
    defaultValues: { coordinateInput: preset.raw },
    onSubmit: ({ value }) => {
      const input = value.coordinateInput.trim()
      setSubmission(parseWithFallback(input, selectedFormat))
      const match = demoPresets.findIndex(
        (p) => normalize(p.raw) === normalize(input)
      )
      if (match >= 0) onPresetMatch?.(match)
    }
  })

  // The hero remounts this panel per preset via `key`, but reset anyway so
  // the panel stays correct for any parent that swaps presets in place.
  useEffect(() => {
    form.setFieldValue('coordinateInput', preset.raw)
    setSelectedFormat(detectFormat(preset.raw))
    setSubmission(parseWithFallback(preset.raw, 'Unknown'))
  }, [form, preset.raw])

  const updateSelectedFormatFromInput = (input: string) => {
    if (!input.trim()) {
      setSelectedFormat('Unknown')
      return
    }
    const format = detectFormat(input)
    setSelectedFormat(format === 'Unknown' ? 'DD' : format)
  }

  const { result } = submission

  return (
    <Flex
      flexDirection='column'
      gap={2}
      width='full'
      background={'bg'}
      border='1px solid'
      borderColor='border'
      rounded='lg'
      padding={{ base: 4, md: 5 }}
      boxShadow='lg'
      textAlign='left'
    >
      <form.Field name='coordinateInput'>
        {(field) => (
          <InputBar
            value={field.state.value}
            onChange={(value) => {
              field.handleChange(value)
              updateSelectedFormatFromInput(value)
            }}
            selectedFormat={selectedFormat}
            onFormatChange={setSelectedFormat}
            onSubmit={() => form.handleSubmit()}
          />
        )}
      </form.Field>
      <StatusStrip submission={submission} />
      {'error' in result ? (
        <ErrorResult error={result.error} />
      ) : 'interpretations' in result ? (
        <AmbiguousResult interpretations={result.interpretations} />
      ) : (
        <SingleResult output={result} maxRows={maxRows} />
      )}
    </Flex>
  )
}

export { ConverterPanel }
