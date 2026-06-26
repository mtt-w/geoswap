import { useEffect, useState } from 'react'
import { philly, southernOcean } from '@/components/landing/data'
import {
  AxisChip,
  ClipboardCard,
  nestedColor,
  raisedColor,
  ValueGroup
} from '@/components/landing/primitives'
import { MapPanel } from '@/components/maps'
import {
  Alert,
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
  axisForOrder,
  buildConversionRows,
  coordinateFormatLabels,
  coordinateFormatOptions,
  detectFormat,
  parseWithFormatFallback
} from '@geoswap/core'
import type {
  ConversionOutput,
  CoordinateFormat,
  ParseError,
  ParseSubmittedResult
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

const formatOptions = createListCollection({
  items: coordinateFormatOptions
})

// The landing page has no reverse geocoder (that's Pro), so place names only
// appear for the demo points we know about.
const placeFor = (lat: number, lng: number) =>
  [philly, southernOcean].find(
    (point) =>
      Math.abs(point.lat - lat) < 0.005 && Math.abs(point.lng - lng) < 0.005
  )?.place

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
    alignItems='center'
    gap={2}
    background={'bg.muted'}
    border='1px solid {colors.border}'
    _focusWithin={{
      borderColor: 'blue.border'
    }}
    onSubmit={(e) => {
      e.preventDefault()
      onSubmit()
    }}
    paddingInlineEnd={1}
    rounded='md'
  >
    <InputGroup
      flex={1}
      minWidth={0}
      endElement={
        <Select.Root
          collection={formatOptions}
          size='xs'
          width='120px'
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
      startElement={
        <Icon boxSize={4} color='fg.subtle'>
          <LuLocate />
        </Icon>
      }
      startElementProps={{ color: 'fg.subtle' }}
    >
      <Input
        paddingEnd='128px'
        fontFamily='mono'
        fontWeight='bold'
        border='none'
        aria-label='Coordinate input'
        focusRing={'none'}
        onChange={(e) => onChange(e.target.value)}
        placeholder='Paste a coordinate…'
        spellCheck='false'
        value={value}
      />
    </InputGroup>
    <Button
      colorPalette='blue'
      disabled={!value.trim()}
      focusRing='inside'
      size='xs'
      type='submit'
    >
      Convert
    </Button>
  </Flex>
)

const StatusStrip = ({ submission }: { submission: ParseSubmittedResult }) => {
  const { parseResult, fallbackInfo } = submission
  const isError = 'error' in parseResult
  const StatusIcon = isError ? LuCircleAlert : LuCircleCheck
  const detected = isError
    ? 'Unknown'
    : coordinateFormatLabels[parseResult.detectedFormat]
  const note = isError
    ? parseResult.error.message
    : 'interpretations' in parseResult
      ? 'Both orderings are in range.'
      : parseResult.order === 'lat,lng'
        ? 'Read as Latitude, Longitude.'
        : parseResult.order === 'lng,lat'
          ? 'Read as Longitude, Latitude.'
          : 'Single grid reference; latitude/longitude order does not apply.'
  return (
    <Flex alignItems='center' flexWrap='wrap' gap={2.5} fontSize='xs'>
      <Flex
        alignItems='center'
        gap={1.5}
        color={isError ? 'orange.fg' : 'blue.fg'}
        fontWeight='semibold'
      >
        <Icon boxSize={3.5}>
          <StatusIcon />
        </Icon>
        {isError ? 'Invalid' : 'Valid coordinate'}
      </Flex>
      <Span color='fg.subtle'>·</Span>

      {fallbackInfo ? (
        <>
          <Text color='orange.fg'>
            Couldn&apos;t parse as{' '}
            {coordinateFormatLabels[fallbackInfo.selectedFormat]} — fell back to{' '}
            {coordinateFormatLabels[fallbackInfo.detectedFormat]}
          </Text>
        </>
      ) : (
        <Text color='fg.muted'>
          Detected <Span fontWeight='bold'>{detected}</Span>
        </Text>
      )}
      <Span color='fg.subtle'>·</Span>
      <Text color='fg.muted'>{note}</Text>
    </Flex>
  )
}

const PlaceRow = ({ place }: { place: string }) => (
  <Flex
    alignItems='center'
    gap={2}
    background={nestedColor}
    border='1px solid'
    borderColor='border'
    paddingX={3}
    paddingY={2.5}
    rounded='md'
  >
    <Icon boxSize={4} color='blue.solid'>
      <LuMapPin />
    </Icon>
    <Box minWidth={0}>
      <Text
        color='fg.subtle'
        fontFamily='mono'
        fontSize='2xs'
        textTransform='uppercase'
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
  <SimpleGrid gap={2} columns={3}>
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
        paddingX={2.5}
        paddingY={2}
        rounded='md'
      >
        <Text
          color='fg.subtle'
          fontFamily='mono'
          fontSize='9px'
          letterSpacing='0.1em'
          textTransform='uppercase'
        >
          {label}
        </Text>
        <Text marginTop={0.5} fontFamily='mono' fontSize='xs' fontWeight='bold'>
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
  const allRows = buildConversionRows(output)
  const rows = maxRows ? allRows.slice(0, maxRows) : allRows
  const place = placeFor(output.decimal.lat, output.decimal.lng)
  const axis = axisForOrder(output.order)
  return (
    <Grid
      gridGap={3.5}
      gridTemplateColumns={{
        base: '1fr',
        md: 'minmax(0,1fr) minmax(0,1.05fr)'
      }}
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
            color='fg.subtle'
            fontFamily='mono'
            fontSize='xs'
            letterSpacing='0.08em'
            textTransform='uppercase'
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
          <Text marginTop={2} color='fg.subtle' fontFamily='mono' fontSize='xs'>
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
        <Text color={`${color}.fg`} fontSize='xs' fontWeight='semibold'>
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
      <Flex alignItems='center' gap={2} color='fg.muted' fontSize='xs'>
        <Icon boxSize={3.5} color={`${color}.solid`}>
          <LuMapPin />
        </Icon>
        <Text truncate>{place ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`}</Text>
      </Flex>
      <ValueGroup>
        {buildConversionRows(output)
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
      <Alert.Root
        status='warning'
        variant='surface'
        colorPalette='orange'
        paddingX={3.5}
        paddingY={3}
        rounded='md'
      >
        <Alert.Indicator color='orange.fg' boxSize={4.5} marginTop={0.5}>
          <LuGitCompareArrows />
        </Alert.Indicator>
        <Alert.Content gap={0}>
          <Alert.Title fontWeight='bold' fontSize='sm'>
            This coordinate could be read two ways
          </Alert.Title>
          <Alert.Description fontSize='xs' color='fg.muted'>
            Both orderings are in range. GeoSwap shows both so you can choose
            the right one.
          </Alert.Description>
        </Alert.Content>
      </Alert.Root>
      <SimpleGrid gap={3.5} columns={{ base: 1, md: 2 }}>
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
    alignItems='flex-start'
    gap={2.5}
    background='orange.subtle'
    border='1px solid'
    borderColor='orange.emphasized'
    paddingX={3.5}
    paddingY={3}
    rounded='md'
  >
    <Icon boxSize={4.5} marginTop={0.5} color='orange.fg'>
      <LuCircleAlert />
    </Icon>
    <Box>
      <Text fontSize='sm' fontWeight='bold'>
        Couldn&apos;t parse that coordinate
      </Text>
      <Text marginTop={0.5} color='fg.muted' fontSize='xs'>
        {error.message}
      </Text>
    </Box>
  </Flex>
)

// Ambiguity reading icons, shown beside each interpretation in the bento.
export const readingIcons = { land: LuBuilding2, ocean: LuWaves }

export interface ConverterPanelProps {
  input: string
  maxRows?: number
}

// Live converter backed by @geoswap/core — the same parsing the extension
// uses. Presets seed the input; any free-text coordinate converts for real.
const ConverterPanel = ({ input, maxRows }: ConverterPanelProps) => {
  const [selectedFormat, setSelectedFormat] = useState<CoordinateFormat>(() =>
    detectFormat(input)
  )
  const [submission, setSubmission] = useState<ParseSubmittedResult>(() =>
    parseWithFormatFallback(input, 'Unknown')
  )

  const form = useForm({
    defaultValues: { coordinateInput: input },
    onSubmit: ({ value }) => {
      const submittedInput = value.coordinateInput.trim()
      setSubmission(parseWithFormatFallback(submittedInput, selectedFormat))
    }
  })

  // Keep the panel synced with clickable homepage examples while preserving
  // manual edits until the parent selects a new example.
  useEffect(() => {
    form.setFieldValue('coordinateInput', input)
    setSelectedFormat(detectFormat(input))
    setSubmission(parseWithFormatFallback(input, 'Unknown'))
  }, [form, input])

  const updateSelectedFormatFromInput = (input: string) => {
    if (!input.trim()) {
      setSelectedFormat('Unknown')
      return
    }
    const format = detectFormat(input)
    setSelectedFormat(format === 'Unknown' ? 'DD' : format)
  }

  const { parseResult } = submission

  return (
    <Flex
      flexDirection='column'
      gap={2}
      width='full'
      padding={{ base: 4, md: 5 }}
      textAlign='left'
      background={'bg'}
      border='1px solid'
      borderColor='border'
      rounded='lg'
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
      {'error' in parseResult ? (
        <ErrorResult error={parseResult.error} />
      ) : 'interpretations' in parseResult ? (
        <AmbiguousResult interpretations={parseResult.interpretations} />
      ) : (
        <SingleResult output={parseResult} maxRows={maxRows} />
      )}
    </Flex>
  )
}

export { ConverterPanel }
