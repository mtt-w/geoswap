import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import noiseImage from '@/assets/noise.png'
import {
  previewLocationUrlFor,
  readingLocationNote,
  type ReadingLocation
} from '@/components/converter/readingLocation'
import { useReadingLocations } from '@/components/converter/useReadingLocations'
import {
  defaultHeroSample,
  fallbackNote,
  formatHintFor,
  groupFormatRows,
  heroAxisRows,
  heroConversionRows,
  heroSamples,
  isUnchangedSubmission,
  readingsFor,
  readingsNote,
  rowDisplayFor,
  submitHeroInput,
  visibleFormatRows,
  type HeroReading,
  type HeroRow
} from '@/components/landing/heroConverterState'
import {
  FmtTag,
  pageColor,
  primaryButtonStyle
} from '@/components/landing/primitives'
// Type-only, so the lazy-loaded map chunk is not pulled in eagerly.
import type { MapFocus } from '@/components/landing/readingsMap'
import { cooperativeGestureStyles } from '@/components/maps'
import { Tooltip, useColorMode } from '@/components/ui'
import {
  Badge,
  Box,
  Button,
  chakra,
  ClientOnly,
  Clipboard,
  createListCollection,
  Flex,
  Icon,
  Input,
  InputGroup,
  Portal,
  Select,
  Skeleton,
  Span,
  Text,
  type BoxProps,
  type FlexProps
} from '@chakra-ui/react'
import {
  coordinateFormatOptions,
  preferenceParseOptions,
  type AxisOrder,
  type CoordinateFormat,
  type CoordinatePreferences
} from '@geoswap/core'
import { MapAttributionInfoTip } from '@geoswap/ui'
import { LuArrowLeftRight, LuSearch } from 'react-icons/lu'

const ReadingsMap = lazy(() => import('@/components/landing/readingsMap'))
const inputId = 'hero-coordinate-input'
const errorId = 'hero-coordinate-error'
const formatOptions = createListCollection({ items: coordinateFormatOptions })

export type ConvertedInput = ReturnType<typeof convertInput>

// Preferences are a signed-in user's; the homepage demo converts without them.
export const convertInput = (
  input: string,
  format?: CoordinateFormat,
  preferences?: CoordinatePreferences
) => {
  const submission = submitHeroInput(
    input,
    format,
    preferences && preferenceParseOptions(preferences)
  )
  return {
    input: input.trim(),
    readings: readingsFor(submission),
    note: readingsNote(submission),
    fallback: fallbackNote(submission)
  }
}

const ConverterToolbar = ({
  submittedInput,
  hasError,
  onConvert
}: {
  submittedInput: string
  hasError: boolean
  onConvert: (input: string, format: CoordinateFormat) => void
}) => {
  const [input, setInput] = useState(defaultHeroSample.raw)
  const [format, setFormat] = useState(() => formatHintFor(input))
  // The page opens on the default sample already converted.
  const [submitted, setSubmitted] = useState({ input, format })
  const invalid = hasError && input.trim() === submittedInput

  const convert = (value: string, valueFormat: CoordinateFormat) => {
    const next = { input: value, format: valueFormat }
    if (isUnchangedSubmission(submitted, next)) return
    setSubmitted(next)
    onConvert(value, valueFormat)
  }

  return (
    <Flex
      as='form'
      alignItems='center'
      flexWrap='wrap'
      gap={{ base: 2, md: 3 }}
      padding={3}
      background={{ base: 'bg.subtle', _dark: 'gray.900' }}
      borderColor='border'
      borderBottomWidth={1}
      onSubmit={(event) => {
        event.preventDefault()
        convert(input, format)
      }}
    >
      <Flex
        alignItems='center'
        flexWrap={{ base: 'wrap', sm: 'nowrap' }}
        flex='1 1 360px'
        gap={1.5}
        padding={1}
        background={pageColor}
        borderWidth={1}
        borderColor='border.emphasized'
        _focusWithin={{ borderColor: 'blue.solid' }}
        rounded='md'
      >
        <InputGroup
          flex={{ base: '1 1 100%', sm: '1 1 160px' }}
          startElement={
            <Icon boxSize={4} color='fg.muted' aria-hidden>
              <LuSearch />
            </Icon>
          }
        >
          <Input
            fontFamily='mono'
            border={0}
            aria-describedby={invalid ? errorId : undefined}
            aria-invalid={invalid || undefined}
            aria-label='Coordinate input'
            autoComplete='off'
            focusRing='none'
            id={inputId}
            onChange={(event) => {
              setInput(event.target.value)
              setFormat(formatHintFor(event.target.value))
            }}
            placeholder='Paste coordinates'
            size='sm'
            spellCheck={false}
            value={input}
          />
        </InputGroup>
        {/* Below sm the input takes the first row and the select stretches
            beside Convert on the second, as on /convert. */}
        <Select.Root
          flex={{ base: 1, sm: 'none' }}
          width={{ sm: '10rem' }}
          collection={formatOptions}
          onValueChange={(event) =>
            setFormat(event.value[0] as CoordinateFormat)
          }
          positioning={{ placement: 'bottom-end' }}
          size='xs'
          value={format === 'Unknown' ? [] : [format]}
        >
          <Select.Control>
            <Select.Trigger
              borderColor='border.emphasized'
              aria-label='Coordinate format'
              rounded='sm'
            >
              <Select.ValueText fontFamily='mono' placeholder='Auto detect' />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Select.Positioner>
              <Select.Content>
                {formatOptions.items.map((option) => (
                  <Select.Item key={option.value} item={option}>
                    {option.label}
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Positioner>
          </Portal>
        </Select.Root>
        <Button
          colorPalette='blue'
          css={primaryButtonStyle}
          disabled={!input.trim()}
          rounded='sm'
          size='xs'
          type='submit'
        >
          Convert
        </Button>
      </Flex>
      {/* Always one row; scrolls sideways when the chips don't fit. */}
      <Flex alignItems='center' gap={2} overflowX='auto' scrollbar='hidden'>
        <Text
          flexShrink={0}
          color='fg.muted'
          fontSize='xs'
          fontWeight='semibold'
        >
          Try an example
        </Text>
        {heroSamples.map(({ tab, raw }) => (
          <Button
            key={tab}
            flexShrink={0}
            fontFamily='mono'
            aria-label={`Use ${tab} example ${raw}`}
            onClick={() => {
              const hint = formatHintFor(raw)
              setInput(raw)
              setFormat(hint)
              convert(raw, hint)
            }}
            rounded='full'
            size='2xs'
            type='button'
            variant='outline'
          >
            <FmtTag textTransform='uppercase'>{tab}</FmtTag>
            {raw}
          </Button>
        ))}
      </Flex>
    </Flex>
  )
}

const ReadingDot = ({
  color,
  marginTop
}: {
  color: HeroReading['color']
  marginTop?: number
}) => (
  <Span
    flexShrink={0}
    boxSize={2.5}
    marginTop={marginTop}
    background={`${color}.solid`}
    aria-hidden
    rounded='full'
  />
)

// One conversion. The whole row copies, and like the previous demo the
// background warms and the Copy pill appears on hover. Only a group's outer
// corners are rounded, and each row's own background gives the noise layer
// something to blend with. Compact rows drop the abbreviation to sit side by side.
type Corners = Pick<BoxProps, 'borderTopRadius' | 'borderBottomRadius'>

const CopyRow = ({
  row,
  color,
  corners,
  compact = false
}: {
  row: HeroRow
  color: HeroReading['color']
  corners?: Corners
  compact?: boolean
}) => (
  // Compact rows share a line. Clipping lets each shrink to its share when the
  // pill grows from Copy to Copied, instead of widening the rail.
  <Clipboard.Root
    flex={compact ? 1 : undefined}
    overflow={compact ? 'hidden' : undefined}
    value={row.value}
  >
    <Clipboard.Trigger asChild>
      <chakra.button
        className='group'
        position='relative'
        alignItems='center'
        display='flex'
        gap={3}
        width='full'
        textAlign='start'
        background='bg.muted'
        borderWidth={1}
        borderColor='border'
        cursor='pointer'
        isolation='isolate'
        css={{ '--color': `colors.${color}.400` }}
        _before={{
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          borderRadius: 'inherit',
          bgImage:
            'radial-gradient(60% 70% at 100% 50%, {var(--color)/20} 0%, transparent 100%)',
          opacity: 0,
          transition: 'opacity 200ms ease-in'
        }}
        _after={{
          content: '""',
          '--animate-from': '150px',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          borderRadius: 'inherit',
          bgImage: `url(${noiseImage})`,
          mixBlendMode: { base: 'hard-light', _dark: 'overlay' },
          opacity: 0,
          transition: 'opacity 200ms ease-in',
          animation: 'bg-position 4.5s linear infinite',
          animationPlayState: 'paused'
        }}
        _hover={{
          _before: { opacity: 1 },
          _after: { opacity: 0.8, animationPlayState: 'running' }
        }}
        focusRingColor={`${color}.solid`}
        focusVisibleRing='inside'
        paddingX={compact ? 3 : 4}
        paddingY={2.5}
        type='button'
        {...corners}
      >
        {/* Compact rows, and rows with no format abbreviation (Location),
            start with their label. */}
        {compact || !row.abbr ? null : (
          <Span
            flex='none'
            width='11'
            color='fg.muted'
            fontFamily='mono'
            fontSize='xs'
          >
            {row.abbr}
          </Span>
        )}
        <Span flex={1} display='grid' overflow='hidden' fontSize='xs'>
          <Span alignItems='center' gap={1.5} display='flex' color='fg.muted'>
            {row.label}
            {row.badge && (
              <Badge
                fontFamily='mono'
                fontWeight='bold'
                colorPalette={color}
                size='xs'
                variant='subtle'
              >
                {row.badge}
              </Badge>
            )}
          </Span>
          <Tooltip content={row.value}>
            <Span fontFamily='mono' truncate>
              {row.value}
            </Span>
          </Tooltip>
        </Span>
        <Clipboard.Context>
          {({ copied }) => (
            <Button
              flexShrink={0}
              opacity={copied ? 1 : 0}
              _groupHover={{ opacity: 1 }}
              _groupFocusVisible={{ opacity: 1 }}
              transition='opacity 150ms'
              asChild
              colorPalette={color}
              size='2xs'
              variant='surface'
            >
              <Span>{copied ? 'Copied' : 'Copy'}</Span>
            </Button>
          )}
        </Clipboard.Context>
      </chakra.button>
    </Clipboard.Trigger>
  </Clipboard.Root>
)

// The selected reading's row tint. The palettes' subtle shades are clean in
// light mode but heavy in dark, so dark mode uses a thin wash of the solid.
const readingTint = ({ color }: HeroReading) => ({
  base: `${color}.subtle`,
  _dark: `${color}.solid/16`
})

// One group of rows, grouped as in the extension's results. Rows sit 4px
// apart; groups sit 8px apart.
const RowGroup = (props: FlexProps) => (
  <Flex flexDirection='column' gap={1} {...props} />
)

// Round only the first row's top and the last row's bottom.
const stackCorners = (index: number, count: number): Corners => ({
  borderTopRadius: index === 0 ? 'xl' : 'none',
  borderBottomRadius: index === count - 1 ? 'xl' : 'none'
})

// Latitude and longitude always share a line. With an altitude, the three
// stack until the rail is wide enough to hold them on one line. Either way
// only the group's outer corners are rounded; under a location row the top
// corners stay square, joining the two.
const sideBySideCorners = (top: 'xl' | 'none') => ({
  '& > :first-child button': {
    borderRadius: 'none',
    borderStartStartRadius: top,
    borderEndStartRadius: 'xl'
  },
  '& > :last-child button': {
    borderRadius: 'none',
    borderStartEndRadius: top,
    borderEndEndRadius: 'xl'
  }
})

const AxisRowGroup = ({
  children,
  count,
  joinsAbove = false
}: {
  children: ReactNode
  count: number
  joinsAbove?: boolean
}) => {
  const top = joinsAbove ? 'none' : 'xl'
  return count < 3 ? (
    <RowGroup flexDirection='row' css={sideBySideCorners(top)}>
      {children}
    </RowGroup>
  ) : (
    <RowGroup
      css={{
        '& > :first-child button': { borderTopRadius: top },
        '& > :last-child button': { borderBottomRadius: 'xl' },
        '@container (min-width: 30rem)': {
          flexDirection: 'row',
          ...sideBySideCorners(top)
        }
      }}
    >
      {children}
    </RowGroup>
  )
}

// The place a reading falls in (Pro). Once found it copies like any other
// row; until then it says why there is nothing to copy. It heads the latitude
// and longitude group, so only its top corners are rounded. A free account
// sees the row locked: a gold Pro badge over a skeleton.
const LocationRow = ({
  color,
  location
}: {
  color: HeroReading['color']
  location: ReadingLocation
}) =>
  location.status === 'locked' ? (
    <Flex
      flexDirection='column'
      color='fg.muted'
      fontSize='xs'
      background='bg.muted'
      borderWidth={1}
      borderColor='border'
      borderTopRadius='xl'
      paddingX={4}
      paddingY={2.5}
    >
      <Span alignItems='center' gap={1.5} display='flex'>
        Location
        <Badge
          fontFamily='mono'
          fontWeight='bold'
          colorPalette='yellow'
          size='xs'
          variant='subtle'
        >
          Pro
        </Badge>
      </Span>
      {/* As in the extension's Pro location card. */}
      <Skeleton
        background='fg.muted'
        opacity={0.3}
        aria-label='Available on Pro'
        filter='blur(3px)'
        marginY={1}
        role='img'
        variant='none'
      >
        <Text textStyle='2xs' fontWeight='bold'>
          Available on Pro
        </Text>
      </Skeleton>
    </Flex>
  ) : location.status === 'found' ? (
    <CopyRow
      row={{ abbr: '', label: 'Location', value: location.place.label }}
      color={color}
      corners={stackCorners(0, 2)}
    />
  ) : (
    <Flex
      flexDirection='column'
      color='fg.muted'
      fontSize='xs'
      background='bg.muted'
      borderWidth={1}
      borderColor='border'
      borderTopRadius='xl'
      paddingX={4}
      paddingY={2.5}
      role='status'
    >
      Location
      <Span color={location.status === 'loading' ? undefined : 'fg'}>
        {readingLocationNote(location)}
      </Span>
    </Flex>
  )

const ConversionsRail = ({
  flowsBelowLg = false,
  location,
  preferences,
  reading
}: {
  // Below lg, part of the page's own scroll rather than a box of its own,
  // with its header sticking under the app's top bar.
  flowsBelowLg?: boolean
  location?: ReadingLocation
  preferences?: CoordinatePreferences
  reading: HeroReading
}) => {
  const [axisOrder, setAxisOrder] = useState<AxisOrder>(
    preferences?.coordinateOrder ?? 'yx'
  )
  const display = preferences && rowDisplayFor(preferences)
  const axisRows = heroAxisRows(reading.output, display)
  const rows = heroConversionRows(reading.output, axisOrder, display)
  // Like the extension, the formats switched off disappear; the latitude and
  // longitude rows always stay.
  const [pairRows, ...otherGroups] = groupFormatRows(
    preferences ? visibleFormatRows(rows, preferences.outputFormats) : rows
  )
  return (
    <Box
      as='aside'
      flexShrink={0}
      overflowY={{ base: flowsBelowLg ? 'visible' : 'auto', lg: 'auto' }}
      width={{ lg: '340px' }}
      maxHeight={{ base: flowsBelowLg ? 'none' : '620px', lg: 'none' }}
      paddingBottom={1.5}
      background={pageColor}
      aria-label='Conversions'
      paddingX={1.5}
      tabIndex={0}
    >
      {/* The negative margin spans the header over the rail's side padding,
          so rows scrolling underneath never show at its edges. */}
      <Flex
        position='sticky'
        zIndex={1}
        // 12: the signed-in top bar's height (the app's chromeRowHeight),
        // not imported, to keep app code out of the homepage bundle.
        top={{ base: flowsBelowLg ? 12 : 0, lg: 0 }}
        alignItems='center'
        gap={2}
        color='fg.muted'
        fontFamily='mono'
        fontSize='xs'
        letterSpacing='0.06em'
        textTransform='uppercase'
        background={pageColor}
        marginX={-1.5}
        paddingX={4}
        paddingY={3}
      >
        <ReadingDot color={reading.color} />
        <Text flex={1}>
          Parsed as{' '}
          {reading.order === 'Lat, Lng'
            ? 'Latitude, Longitude'
            : 'Longitude, Latitude'}
        </Text>
        {/* Swaps the order of the pair formats, as in the previous demo. */}
        {pairRows.length ? (
          <Button
            flexShrink={0}
            fontFamily='body'
            letterSpacing='normal'
            textTransform='none'
            aria-pressed={axisOrder === 'xy'}
            colorPalette={reading.color}
            onClick={() =>
              setAxisOrder((current) => (current === 'yx' ? 'xy' : 'yx'))
            }
            size='2xs'
            variant='subtle'
          >
            <LuArrowLeftRight />
            Flip coordinates
          </Button>
        ) : null}
      </Flex>
      <Flex flexDirection='column' gap={2} containerType='inline-size'>
        <RowGroup>
          {location ? (
            <LocationRow color={reading.color} location={location} />
          ) : null}
          <AxisRowGroup count={axisRows.length} joinsAbove={!!location}>
            {axisRows.map((row) => (
              <CopyRow key={row.abbr} row={row} color={reading.color} compact />
            ))}
          </AxisRowGroup>
        </RowGroup>
        {pairRows.length ? (
          <RowGroup>
            {pairRows.map((row, index) => (
              <CopyRow
                key={row.abbr}
                row={row}
                color={reading.color}
                corners={stackCorners(index, pairRows.length)}
              />
            ))}
          </RowGroup>
        ) : null}
        {otherGroups
          .filter((rows) => rows.length)
          .map((rows) => (
            <RowGroup key={rows[0]?.abbr}>
              {rows.map((row, index) => (
                <CopyRow
                  key={row.abbr}
                  row={row}
                  color={reading.color}
                  corners={stackCorners(index, rows.length)}
                />
              ))}
            </RowGroup>
          ))}
      </Flex>
    </Box>
  )
}

interface ReadingsWorkspaceProps {
  result: ConvertedInput
  // The map's height below lg; from lg the workspace takes the lg height and
  // the map and rail sit side by side.
  height: { base: string; md: string; lg: string }
  // Shown in the readings card while there is no input yet.
  placeholder?: ReactNode
  // A signed-in user's preferences: axis order, visible formats, precision.
  preferences?: CoordinatePreferences
  // Off when the map fills its page, so a plain scroll zooms it.
  scrollLock?: boolean
  // The workspace is the whole page (the signed-in Convert page). Below lg
  // the map fills the screen until there is a reading, and the conversions
  // then flow on in the page rather than scrolling in a box of their own.
  fillsPage?: boolean
  // Each reading's location lookup (Pro, signed-in Convert page only).
  locations?: Partial<Record<HeroReading['letter'], ReadingLocation>>
  onPickPoint?: (coordinate: string) => void
}

// A found place names its reading; otherwise the reading keeps its letter.
const readingTitle = (reading: HeroReading, location?: ReadingLocation) =>
  location?.status === 'found' && !reading.named
    ? location.place.label
    : reading.place

// Shared by the homepage converter and the signed-in Convert page.
export const ReadingsWorkspace = ({
  fillsPage = false,
  result,
  height,
  locations,
  placeholder,
  preferences,
  onPickPoint,
  scrollLock = true
}: ReadingsWorkspaceProps) => {
  const [selection, setSelection] = useState<{
    result: ConvertedInput
    selected: number
    focus: MapFocus | null
  }>({
    result,
    selected: 0,
    focus: null
  })
  const { selected, focus } = selection
  if (selection.result !== result) {
    setSelection({ result, selected: 0, focus: null })
  }
  const cardRef = useRef<HTMLDivElement>(null)
  const { colorMode } = useColorMode()
  const { fallback: fallbackWarning, note, readings } = result
  const activeReading = readings[selected]
  const ambiguous = readings.length === 2
  const waiting = !result.input && placeholder
  const fallback = <Skeleton position='absolute' inset={0} />

  return (
    <Flex
      flexDirection={{ base: 'column', lg: 'row' }}
      flex={fillsPage ? 1 : undefined}
      height={{ lg: height.lg }}
    >
      {/* Isolated so MapLibre's z-index 99999 "Ctrl + scroll" overlay stays
            inside the map instead of covering the sticky nav. The overlay is
            restyled to match the readings card. */}
      <Box
        position='relative'
        flex='1 1 auto'
        overflow='hidden'
        height={
          fillsPage && waiting
            ? 'auto'
            : { base: height.base, md: height.md, lg: 'auto' }
        }
        background='bg.subtle'
        borderColor='border'
        borderRightWidth={{ lg: activeReading ? 1 : 0 }}
        borderBottomWidth={{ base: activeReading ? 1 : 0, lg: 0 }}
        css={cooperativeGestureStyles}
        isolation='isolate'
      >
        <Box
          ref={cardRef}
          position='absolute'
          zIndex={3}
          top={{ base: 3, md: 4 }}
          left={{ base: 3, md: 4 }}
          overflow='hidden'
          width='300px'
          maxWidth='calc(100% - 68px)'
          background='bg.panel'
          borderWidth={1}
          borderColor='border.emphasized'
          rounded='lg'
        >
          {waiting ? (
            placeholder
          ) : (
            <>
              <Flex
                alignItems='center'
                justifyContent='space-between'
                gap={2}
                fontSize='sm'
                fontWeight='medium'
                borderColor='border.muted'
                borderBottomWidth={1}
                paddingX={3}
                paddingY={2.5}
              >
                {ambiguous
                  ? '2 valid readings'
                  : activeReading
                    ? '1 reading'
                    : 'No readings'}
                <Span
                  color={
                    ambiguous
                      ? 'lime.fg'
                      : activeReading
                        ? 'green.fg'
                        : 'red.fg'
                  }
                  fontFamily='mono'
                  fontSize='xs'
                  letterSpacing='0.04em'
                >
                  {ambiguous
                    ? 'AMBIGUOUS'
                    : activeReading
                      ? 'VALID'
                      : 'INVALID'}
                </Span>
              </Flex>
              {readings.map((reading, index) => (
                <chakra.button
                  key={reading.letter}
                  alignItems='flex-start'
                  display='flex'
                  gap={2.5}
                  width='full'
                  textAlign='start'
                  background={
                    selected === index ? readingTint(reading) : undefined
                  }
                  borderBottomWidth={1}
                  borderColor='border.muted'
                  cursor='pointer'
                  _hover={{ background: readingTint(reading) }}
                  aria-pressed={index === selected}
                  focusRingColor={`${reading.color}.solid`}
                  focusVisibleRing='inside'
                  onClick={() =>
                    setSelection((current) => ({
                      result,
                      selected: index,
                      focus: { index, count: (current.focus?.count ?? 0) + 1 }
                    }))
                  }
                  paddingX={3}
                  paddingY={2}
                  type='button'
                >
                  <ReadingDot color={reading.color} marginTop={1.5} />
                  <Span
                    gap={0.5}
                    display='grid'
                    fontSize='sm'
                    fontWeight='medium'
                  >
                    {readingTitle(reading, locations?.[reading.letter])}
                    <Span
                      color='fg.muted'
                      fontFamily='mono'
                      fontSize='xs'
                      fontWeight='normal'
                    >
                      {reading.letter} · {reading.order} · {reading.coordinate}
                    </Span>
                  </Span>
                </chakra.button>
              ))}
              {/* A format fallback is a warning, in orange, at every size. */}
              {fallbackWarning ? (
                <Text
                  color='orange.fg'
                  fontSize='xs'
                  fontWeight='medium'
                  borderColor='border.muted'
                  borderBottomWidth={1}
                  paddingX={3}
                  paddingY={2}
                  role='status'
                >
                  {fallbackWarning}
                </Text>
              ) : null}
              {/* On small screens the footnote would bury the map, so only an
                error message keeps it there. */}
              <Text
                color='fg.muted'
                fontSize='xs'
                hideBelow={activeReading ? 'md' : undefined}
                id={activeReading ? undefined : errorId}
                paddingX={3}
                paddingY={2.5}
                role={activeReading ? undefined : 'alert'}
              >
                {note}
              </Text>
            </>
          )}
        </Box>
        <ClientOnly fallback={fallback}>
          <Suspense fallback={fallback}>
            <ReadingsMap
              cardRef={cardRef}
              colorMode={colorMode}
              focus={focus}
              input={result.input}
              readings={readings}
              selected={selected}
              onSelect={(index) =>
                setSelection((current) => ({ ...current, selected: index }))
              }
              onPickPoint={onPickPoint}
              scrollLock={scrollLock}
            />
          </Suspense>
        </ClientOnly>
        <Text
          position='absolute'
          bottom={1.5}
          left={2}
          color='fg.muted'
          fontFamily='mono'
          fontSize='2xs'
          background='bg.panel'
          pointerEvents='none'
          paddingX={1.5}
          paddingY={0.5}
          rounded='sm'
        >
          WGS 84 · EPSG:4326
        </Text>
        <MapAttributionInfoTip />
      </Box>
      {activeReading ? (
        <ConversionsRail
          key={`${result.input}:${activeReading.letter}`}
          flowsBelowLg={fillsPage}
          location={locations?.[activeReading.letter]}
          preferences={preferences}
          reading={activeReading}
        />
      ) : null}
    </Flex>
  )
}

// `locationToken` turns on the homepage location preview: the homepage
// loader issues it only on GeoSwap's own hosts with the preview flag on.
const HeroConverter = ({
  locationToken
}: {
  locationToken?: string | null
}) => {
  const [result, setResult] = useState(() =>
    convertInput(defaultHeroSample.raw)
  )
  const locations = useReadingLocations(
    result.readings,
    locationToken ? previewLocationUrlFor(locationToken) : undefined
  )
  // Bumped on every conversion, so the workspace resets even when the same
  // input is converted again.
  const [conversion, setConversion] = useState(0)

  return (
    <Box
      as='section'
      overflow='hidden'
      background={pageColor}
      borderWidth={1}
      borderColor='border'
      aria-label='Live converter'
      id='converter'
      rounded='lg'
      scrollMarginTop='80px'
    >
      <ConverterToolbar
        hasError={!result.readings.length}
        submittedInput={result.input}
        onConvert={(value, format) => {
          setResult(convertInput(value, format))
          setConversion((count) => count + 1)
        }}
      />
      <ReadingsWorkspace
        key={conversion}
        height={{ base: '420px', md: '500px', lg: '620px' }}
        locations={locations}
        result={result}
      />
    </Box>
  )
}

export { HeroConverter }
