import { useEffect, useState, type ReactNode } from 'react'
import { alexandria, giza } from '@/components/landing/data'
import {
  AxisChip,
  ClipboardCard,
  raisedColor
} from '@/components/landing/primitives'
import { MapPanel } from '@/components/maps'
import {
  Alert,
  Box,
  Button,
  Collapsible,
  createListCollection,
  Flex,
  Grid,
  Icon,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Span,
  Text,
  type ButtonProps
} from '@chakra-ui/react'
import {
  axisForOrder,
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
  LuArrowLeftRight,
  LuBuilding2,
  LuCircleAlert,
  LuCircleCheck,
  LuGitCompareArrows,
  LuMapPinned,
  LuWaves
} from 'react-icons/lu'

import { buildConverterResultRows, type AxisOrder } from './conversionRows'
import { initialSubmission } from './converterState'

const formatOptions = createListCollection({
  items: coordinateFormatOptions
})

// The landing page has no reverse geocoder (that's Pro), so place names only
// appear for the demo points we know about.
const placeFor = (lat: number, lng: number) =>
  [giza, alexandria].find(
    (point) =>
      Math.abs(point.lat - lat) < 0.005 && Math.abs(point.lng - lng) < 0.005
  )?.place

const InputBar = ({
  autoFocus,
  value,
  onChange,
  selectedFormat,
  onFormatChange,
  onSubmit
}: {
  autoFocus?: boolean
  value: string
  onChange: (value: string) => void
  selectedFormat: CoordinateFormat
  onFormatChange: (format: CoordinateFormat) => void
  onSubmit: () => void
}) => (
  // Below sm the input takes the first row and the format and submit controls
  // share the second, so a long coordinate never runs under the select.
  <Flex
    as='form'
    alignItems='center'
    flexWrap={{ base: 'wrap', sm: 'nowrap' }}
    gap={{ base: 1, sm: 2 }}
    paddingBottom={{ base: 1, sm: 0 }}
    background='bg.muted'
    border='1px solid {colors.border}'
    _focusWithin={{
      borderColor: 'blue.border'
    }}
    onSubmit={(e) => {
      e.preventDefault()
      onSubmit()
    }}
    paddingInlineEnd={1}
    paddingInlineStart={{ base: 1, sm: 0 }}
    rounded='md'
  >
    <Input
      flex={{ base: '1 1 100%', sm: 1 }}
      fontFamily='mono'
      fontWeight='bold'
      border='none'
      aria-label='Coordinate input'
      autoFocus={autoFocus}
      focusRing='none'
      onChange={(e) => onChange(e.target.value)}
      placeholder='Paste a coordinate…'
      spellCheck='false'
      value={value}
    />
    <Select.Root
      collection={formatOptions}
      size='xs'
      flex={{ base: 1, sm: 'none' }}
      width={{ sm: '10rem' }}
      value={selectedFormat !== 'Unknown' ? [selectedFormat] : []}
      onValueChange={(e) => onFormatChange(e.value[0] as CoordinateFormat)}
      positioning={{ placement: 'bottom-end' }}
    >
      <Select.Control>
        <Select.Trigger
          rounded='md'
          background={raisedColor}
          aria-label='Coordinate format'
        >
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

// Separates status items from sm up. Phones wrap the items with plain spacing
// instead, so no line starts or ends on a dot.
const StatusDot = () => (
  <Span marginEnd={2.5} color='fg.subtle' hideBelow='sm'>
    ·
  </Span>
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
    <Flex
      alignItems='center'
      flexWrap='wrap'
      rowGap={1}
      columnGap={{ base: 3, sm: 2.5 }}
      fontSize='xs'
    >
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
      {fallbackInfo ? (
        <Text color='orange.fg'>
          <StatusDot />
          Couldn&apos;t parse as{' '}
          {coordinateFormatLabels[fallbackInfo.selectedFormat]} — fell back to{' '}
          {coordinateFormatLabels[fallbackInfo.detectedFormat]}
        </Text>
      ) : (
        <Text color='fg.muted'>
          <StatusDot />
          Detected <Span fontWeight='bold'>{detected}</Span>
        </Text>
      )}
      {!isError && (
        <Text color='fg.muted'>
          <StatusDot />
          {note}
        </Text>
      )}
    </Flex>
  )
}

const CoordinateSummaryCards = ({
  place,
  lat,
  lng,
  altitude,
  color = 'blue'
}: {
  place?: string
  lat: number
  lng: number
  altitude?: number
  color?: 'blue' | 'lime'
}) => (
  <Flex flexDirection='column' gap={1}>
    <ClipboardCard label='Location' value={place} color={color} />
    <Flex gap={1}>
      <ClipboardCard
        label='Longitude'
        value={lng.toFixed(6)}
        borderTopLeftRadius={'0 !important'}
        borderBottomLeftRadius='xl !important'
        borderRightRadius='0 !important'
        badge={'X'}
        color={color}
      />
      <ClipboardCard
        label='Latitude'
        value={lat.toFixed(6)}
        borderLeftRadius={'0 !important'}
        borderTopRightRadius={'0 !important'}
        badge={'Y'}
        color={color}
      />
      {altitude !== undefined && (
        <ClipboardCard
          label='Altitude'
          value={`${altitude} m`}
          borderLeftRadius='0 !important'
          borderTopRightRadius={'0 !important'}
          badge={'Z'}
          color={color}
        />
      )}
    </Flex>
  </Flex>
)

const MoreFormatsButton = ({
  expanded,
  count,
  onClick,
  colorPalette = 'gray'
}: {
  expanded: boolean
  count: number
  onClick: () => void
  colorPalette?: 'blue' | 'lime' | 'gray'
}) => (
  <Button
    width='full'
    height='auto'
    borderRadius='full'
    aria-expanded={expanded}
    colorPalette={colorPalette}
    onClick={onClick}
    paddingY={1}
    size='xs'
    variant='surface'
  >
    {expanded ? 'Hide extra formats' : `+ ${count} more formats`}
  </Button>
)

const RowList = ({
  rows,
  color
}: {
  rows: ReturnType<typeof buildConverterResultRows>
  color?: 'blue' | 'lime'
}) => (
  <Flex flexDirection='column' gap={1}>
    {rows.map((row) => (
      <ClipboardCard
        key={row.label}
        label={row.label}
        badge={row.badge}
        value={row.value}
        color={color}
      />
    ))}
  </Flex>
)

// Swaps the X/Y order of the output rows. Subtle so the Convert button stays
// the only solid action in the panel.
const FlipButton = ({
  color,
  ...props
}: ButtonProps & { color: 'blue' | 'lime' }) => (
  <Button colorPalette={color} size='2xs' variant='subtle' {...props}>
    <LuArrowLeftRight />
    Flip coordinates
  </Button>
)

const SingleResult = ({
  output,
  maxRows
}: {
  output: ConversionOutput
  maxRows?: number
}) => {
  const [axisOrder, setAxisOrder] = useState<AxisOrder>('yx')
  const [expanded, setExpanded] = useState(false)
  const allRows = buildConverterResultRows(output, axisOrder)
  const visibleRows = maxRows ? allRows.slice(0, maxRows) : allRows
  const hiddenRows = maxRows ? allRows.slice(maxRows) : []
  const place = placeFor(output.decimal.lat, output.decimal.lng)
  const color = axisForOrder(output.order) === 'yx' ? 'lime' : 'blue'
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
          color={color}
          height={200}
          zoom={11}
        />
        <CoordinateSummaryCards
          place={place}
          lat={output.decimal.lat}
          lng={output.decimal.lng}
          altitude={output.decimal.altitude}
          color={color}
        />
      </Flex>
      <Box>
        <FlipButton
          color={color}
          onClick={() =>
            setAxisOrder((current) => (current === 'yx' ? 'xy' : 'yx'))
          }
          display='flex'
          marginBottom={2}
          marginLeft='auto'
        />
        <Flex flexDirection='column' gap={2}>
          <RowList rows={visibleRows} color={color} />
          {hiddenRows.length > 0 && (
            <>
              <MoreFormatsButton
                expanded={expanded}
                count={hiddenRows.length}
                onClick={() => setExpanded((current) => !current)}
                colorPalette={color}
              />
              <Collapsible.Root
                open={expanded}
                onOpenChange={(e) => setExpanded(e.open)}
                unmountOnExit
              >
                <Collapsible.Content>
                  <RowList rows={hiddenRows} color={color} />
                </Collapsible.Content>
              </Collapsible.Root>
            </>
          )}
        </Flex>
      </Box>
    </Grid>
  )
}

// One reading's heading, map, and location; its format rows render separately.
const ReadingOverview = ({
  output,
  color,
  axis,
  heading,
  onFlip
}: {
  output: ConversionOutput
  color: 'blue' | 'lime'
  axis: 'xy' | 'yx'
  heading: string
  onFlip: () => void
}) => {
  const { lat, lng } = output.decimal
  const place = placeFor(lat, lng)
  return (
    <Flex flexDirection='column' gap={2.5}>
      <Flex alignItems='center' gap={2}>
        <AxisChip kind={axis} />
        <Text color={`${color}.fg`} fontSize='xs' fontWeight='semibold'>
          {heading}
        </Text>
        <FlipButton color={color} onClick={onFlip} marginLeft='auto' />
      </Flex>
      <MapPanel
        lat={lat}
        lng={lng}
        color={color}
        height={180}
        zoom={lat < -50 ? 3 : 10}
      />
      <CoordinateSummaryCards
        place={place}
        lat={lat}
        lng={lng}
        altitude={output.decimal.altitude}
        color={color}
      />
    </Flex>
  )
}

// Rows for one ambiguity reading, with its own X/Y flip state. Kept up here so
// a single toggle below the grid can expand the hidden rows of both readings.
const useReadingRows = (output: ConversionOutput) => {
  const [axisOrder, setAxisOrder] = useState<AxisOrder>('yx')
  return {
    rows: buildConverterResultRows(output, axisOrder),
    flip: () => setAxisOrder((current) => (current === 'yx' ? 'xy' : 'yx'))
  }
}

const AMBIGUOUS_VISIBLE_ROWS = 3

const AmbiguousResult = ({
  interpretations
}: {
  interpretations: [ConversionOutput, ConversionOutput]
}) => {
  const [latLng, lngLat] = interpretations
  const [expanded, setExpanded] = useState(false)
  const lngLatReading = useReadingRows(lngLat)
  const latLngReading = useReadingRows(latLng)
  const hiddenCount = Math.max(
    lngLatReading.rows.length - AMBIGUOUS_VISIBLE_ROWS,
    latLngReading.rows.length - AMBIGUOUS_VISIBLE_ROWS,
    0
  )
  return (
    <Flex flexDirection='column' gap={3.5}>
      <Alert.Root
        status='info'
        variant='subtle'
        colorPalette='blue'
        alignItems='center'
        paddingX={3.5}
        paddingY={2}
        rounded='md'
      >
        <Alert.Indicator boxSize={4}>
          <LuGitCompareArrows />
        </Alert.Indicator>
        <Alert.Title fontWeight='semibold' fontSize='sm'>
          The provided coordinates could be parsed two ways
        </Alert.Title>
      </Alert.Root>
      <Flex flexDirection='column' gap={2.5}>
        {/* Both readings' maps come first, then both format lists: side by
            side from md, and on phones the two locations stay together for
            comparison before any formats. */}
        <SimpleGrid
          rowGap={{ base: 3.5, md: 2.5 }}
          columnGap={3.5}
          columns={{ base: 1, md: 2 }}
        >
          <ReadingOverview
            output={lngLat}
            color='blue'
            axis='xy'
            heading='Parsed as Longitude, Latitude'
            onFlip={lngLatReading.flip}
          />
          <ReadingOverview
            output={latLng}
            color='lime'
            axis='yx'
            heading='Parsed as Latitude, Longitude'
            onFlip={latLngReading.flip}
          />
          <RowList
            rows={lngLatReading.rows.slice(0, AMBIGUOUS_VISIBLE_ROWS)}
            color='blue'
          />
          <RowList
            rows={latLngReading.rows.slice(0, AMBIGUOUS_VISIBLE_ROWS)}
            color='lime'
          />
        </SimpleGrid>
        {hiddenCount > 0 && (
          <>
            <MoreFormatsButton
              expanded={expanded}
              count={hiddenCount}
              onClick={() => setExpanded((current) => !current)}
            />
            <Collapsible.Root
              open={expanded}
              onOpenChange={(e) => setExpanded(e.open)}
              unmountOnExit
            >
              <Collapsible.Content>
                <SimpleGrid gap={3.5} columns={{ base: 1, md: 2 }}>
                  <RowList
                    rows={lngLatReading.rows.slice(AMBIGUOUS_VISIBLE_ROWS)}
                    color='blue'
                  />
                  <RowList
                    rows={latLngReading.rows.slice(AMBIGUOUS_VISIBLE_ROWS)}
                    color='lime'
                  />
                </SimpleGrid>
              </Collapsible.Content>
            </Collapsible.Root>
          </>
        )}
      </Flex>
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

const EmptyResult = () => (
  <Flex
    alignItems='center'
    justifyContent='center'
    flexDirection='column'
    gap={2}
    minHeight='220px'
    marginTop={2}
    padding={6}
    textAlign='center'
    border='1px dashed'
    borderColor='border'
    rounded='xl'
  >
    <Icon boxSize={6} color='fg.subtle'>
      <LuMapPinned />
    </Icon>
    <Text fontSize='sm' fontWeight='semibold'>
      Results appear after you convert
    </Text>
    <Text maxWidth='sm' color='fg.muted' fontSize='sm'>
      You&apos;ll see the detected format, a map for each valid reading, and
      every output format ready to copy.
    </Text>
  </Flex>
)

// Ambiguity reading icons, shown beside each interpretation in the bento.
export const readingIcons = { land: LuBuilding2, ocean: LuWaves }

export interface ConverterPanelProps {
  input: string
  maxRows?: number
  // Parse `input` immediately (homepage demo). When false, `input` only fills
  // the field and results wait for an explicit submit.
  autoSubmit?: boolean
  // Extra controls rendered below the input bar.
  children?: ReactNode
  // Focus the input on mount (signed-in Convert page only).
  autoFocus?: boolean
}

// Live converter backed by @geoswap/core — the same parsing the extension
// uses. Presets seed the input; any free-text coordinate converts for real.
const ConverterPanel = ({
  input,
  maxRows,
  autoSubmit = true,
  children,
  autoFocus
}: ConverterPanelProps) => {
  const [selectedFormat, setSelectedFormat] = useState<CoordinateFormat>(() =>
    detectFormat(input)
  )
  const [submission, setSubmission] = useState(() =>
    initialSubmission(input, autoSubmit)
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
    setSubmission(initialSubmission(input, autoSubmit))
  }, [autoSubmit, form, input])

  const updateSelectedFormatFromInput = (input: string) => {
    if (!input.trim()) {
      setSelectedFormat('Unknown')
      return
    }
    const format = detectFormat(input)
    setSelectedFormat(format === 'Unknown' ? 'DD' : format)
  }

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
      borderRadius='2xl'
    >
      <form.Field name='coordinateInput'>
        {(field) => (
          <InputBar
            autoFocus={autoFocus}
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
      {children}
      {submission ? (
        <>
          <StatusStrip submission={submission} />
          {'error' in submission.parseResult ? (
            <ErrorResult error={submission.parseResult.error} />
          ) : 'interpretations' in submission.parseResult ? (
            <AmbiguousResult
              interpretations={submission.parseResult.interpretations}
            />
          ) : (
            <SingleResult output={submission.parseResult} maxRows={maxRows} />
          )}
        </>
      ) : (
        <EmptyResult />
      )}
    </Flex>
  )
}

export { ConverterPanel }
