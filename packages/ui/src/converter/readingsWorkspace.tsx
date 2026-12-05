import { lazy, Suspense, use, useRef, useState, type ReactNode } from 'react'
import {
  Badge,
  Box,
  Button,
  chakra,
  ClientOnly,
  Clipboard,
  Flex,
  Skeleton,
  Span,
  Text,
  type BoxProps,
  type FlexProps
} from '@chakra-ui/react'
import {
  crsShortName,
  findCrs,
  getEffectivePrecision,
  preferenceParseOptions,
  UTM_UNSUPPORTED_VALUE,
  type AxisOrder,
  type CoordinateFormat,
  type CoordinatePreferences,
  type CrsDefinition
} from '@geoswap/core'
import { LuArrowLeftRight } from 'react-icons/lu'

import noiseImage from '../assets/noise.png'
import { MapAttributionInfoTip } from '../components/mapAttribution'
import { Tooltip, useColorMode } from '../components/ui'
import { cooperativeGestureStyles } from '../maps/gestures'
import { readingLocationNote, type ReadingLocation } from './readingLocation'
import {
  convertedInputFrom,
  groupFormatRows,
  heroAxisRows,
  heroConversionRows,
  rowDisplayFor,
  submitHeroInput,
  visibleFormatRows,
  type ConvertedInput,
  type HeroReading,
  type HeroRow
} from './readings'
// Type-only, so the lazy-loaded map chunk is not pulled in eagerly.
import type { MapFocus } from './readingsMap'

const ReadingsMap = lazy(() => import('./readingsMap'))

// proj4 loads only once there are projections to show, keeping it out of the
// homepage's bundle. Kept, so a remounted rail doesn't wait for it again.
let projector:
  | Promise<typeof import('@geoswap/core/projections/toProjected')>
  | undefined
const loadProjector = () =>
  (projector ??= import('@geoswap/core/projections/toProjected'))

// A responsive value, or, in a workspace that is always laid out wide, its lg
// value at every size.
const fromLg = <T,>(wide: boolean, value: { base?: T; md?: T; lg: T }) =>
  wide ? value.lg : value

// The readings card's message when nothing could be read, for an input to
// point at with aria-describedby.
export const readingsErrorId = 'hero-coordinate-error'

// Preferences are a signed-in user's; the homepage demo converts without them.
export const convertInput = (
  input: string,
  format?: CoordinateFormat,
  preferences?: CoordinatePreferences
) =>
  convertedInputFrom(
    input,
    submitHeroInput(
      input,
      format,
      preferences && preferenceParseOptions(preferences)
    )
  )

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
          <Span fontFamily='mono' truncate>
            {row.value}
          </Span>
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

// A row with nothing to copy, such as UTM near the poles or a projected
// system the reading is outside of. Laid out like a copy row, so the format
// codes line up.
const NoteRow = ({
  abbr,
  corners,
  label,
  note
}: {
  abbr: string
  corners: Corners
  label: string
  note: string
}) => (
  <Flex
    alignItems='center'
    gap={3}
    color='fg.muted'
    fontSize='xs'
    background='bg.muted'
    borderWidth={1}
    borderColor='border'
    paddingX={4}
    paddingY={2.5}
    {...corners}
  >
    <Span flex='none' width='11' fontFamily='mono'>
      {abbr}
    </Span>
    <Span display='grid'>
      {label}
      <Span color='fg'>{note}</Span>
    </Span>
  </Flex>
)

// The reading in each projected system the user added (Pro), after the other
// formats. Easting comes first, as these systems write it; Flip leaves it.
const ProjectionRows = ({
  color,
  definitions,
  padDecimals,
  precision,
  reading
}: {
  color: HeroReading['color']
  definitions: CrsDefinition[]
  padDecimals: boolean
  precision: number
  reading: HeroReading
}) => {
  const { toProjected } = use(loadProjector())

  return (
    <RowGroup>
      {definitions.map((definition, index) => {
        const corners = stackCorners(index, definitions.length)
        const projected = toProjected(reading.lat, reading.lng, definition, {
          precision,
          padDecimals
        })

        return projected.status === 'projected' ? (
          <CopyRow
            key={definition.code}
            row={{
              abbr: String(definition.code),
              label: crsShortName(definition),
              badge: 'E, N',
              value: projected.value
            }}
            color={color}
            corners={corners}
          />
        ) : (
          <NoteRow
            key={definition.code}
            abbr={String(definition.code)}
            corners={corners}
            label={crsShortName(definition)}
            note='Outside this system’s area'
          />
        )
      })}
    </RowGroup>
  )
}

const ProjectionRowsSkeleton = ({ count }: { count: number }) => (
  <RowGroup>
    {Array.from({ length: count }, (_, index) => (
      <Skeleton key={index} height='13.5' {...stackCorners(index, count)} />
    ))}
  </RowGroup>
)

const ConversionsRail = ({
  flowsBelowLg = false,
  location,
  preferences,
  reading,
  showProjections = false,
  wide = false
}: {
  // Below lg, part of the page's own scroll rather than a box of its own,
  // with its header sticking under the app's top bar.
  flowsBelowLg?: boolean
  location?: ReadingLocation
  preferences?: CoordinatePreferences
  reading: HeroReading
  // The user's projected systems are shown (Pro).
  showProjections?: boolean
  // Laid out as from lg at every size.
  wide?: boolean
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
  const projections =
    showProjections && preferences
      ? preferences.projections.flatMap((code) => findCrs(code) ?? [])
      : []
  return (
    <Box
      as='aside'
      flexShrink={0}
      overflowY={fromLg(wide, {
        base: flowsBelowLg ? 'visible' : 'auto',
        lg: 'auto'
      })}
      width={fromLg(wide, { lg: '340px' })}
      maxHeight={fromLg(wide, {
        base: flowsBelowLg ? 'none' : '620px',
        lg: 'none'
      })}
      paddingBottom={1.5}
      background='bg.page'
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
        top={fromLg(wide, { base: flowsBelowLg ? 12 : 0, lg: 0 })}
        alignItems='center'
        gap={2}
        color='fg.muted'
        fontFamily='mono'
        fontSize='xs'
        letterSpacing='0.06em'
        textTransform='uppercase'
        background='bg.page'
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
          <Tooltip
            content={`Only flips ${axisOrder === 'yx' ? 'lat/lng' : 'lng/lat'} formats.`}
          >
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
          </Tooltip>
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
              {rows.map((row, index) =>
                // UTM, MGRS and USNG stop short of the poles.
                row.value === UTM_UNSUPPORTED_VALUE ? (
                  <NoteRow
                    key={row.abbr}
                    abbr={row.abbr}
                    corners={stackCorners(index, rows.length)}
                    label={row.label}
                    note='Outside UTM limits'
                  />
                ) : (
                  <CopyRow
                    key={row.abbr}
                    row={row}
                    color={reading.color}
                    corners={stackCorners(index, rows.length)}
                  />
                )
              )}
            </RowGroup>
          ))}
        {preferences && projections.length ? (
          <Suspense
            fallback={<ProjectionRowsSkeleton count={projections.length} />}
          >
            <ProjectionRows
              color={reading.color}
              definitions={projections}
              padDecimals={preferences.padDecimals}
              precision={getEffectivePrecision(preferences).projected}
              reading={reading}
            />
          </Suspense>
        ) : null}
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
  // Shows the projected systems in the preferences (Pro).
  showProjections?: boolean
  onPickPoint?: (coordinate: string) => void
  // Laid out as from lg at every size, with the map and rail side by side:
  // the extension popup is narrower than lg but has room for both.
  wide?: boolean
  // Side by side, the rail slides in when the first reading arrives, easing
  // the map narrower rather than snapping it (the extension and /convert).
  animateRail?: boolean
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
  scrollLock = true,
  showProjections = false,
  wide = false,
  animateRail = false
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
  const rail = activeReading ? (
    <ConversionsRail
      key={`${result.input}:${activeReading.letter}`}
      flowsBelowLg={fillsPage}
      wide={wide}
      location={locations?.[activeReading.letter]}
      preferences={preferences}
      reading={activeReading}
      showProjections={showProjections}
    />
  ) : null

  return (
    <Flex
      flexDirection={fromLg(wide, { base: 'column', lg: 'row' })}
      flex={fillsPage ? 1 : undefined}
      // The sliding rail starts past the edge; clip it here, so the page
      // around never scrolls sideways. Clip rather than hidden, which would
      // stop the rail's header sticking to the page's scroll.
      overflowX={animateRail ? 'clip' : undefined}
      height={fromLg(wide, { lg: height.lg })}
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
            : fromLg(wide, {
                base: height.base,
                md: height.md,
                lg: 'auto'
              })
        }
        background='bg.subtle'
        borderColor='border'
        borderRightWidth={fromLg(wide, { lg: activeReading ? 1 : 0 })}
        borderBottomWidth={fromLg(wide, { base: activeReading ? 1 : 0, lg: 0 })}
        css={cooperativeGestureStyles}
        isolation='isolate'
      >
        <Box
          ref={cardRef}
          position='absolute'
          zIndex={3}
          top={2}
          left={2}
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
                id={activeReading ? undefined : readingsErrorId}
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
              smoothResize={animateRail}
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
      {rail && animateRail ? (
        // The slide is on this wrapper, which stays while there are readings;
        // the rail itself remounts for each input and reading.
        <Flex
          flexDirection={fromLg(wide, { base: 'column', lg: 'row' })}
          flexShrink={0}
          _motionReduce={{ transition: 'none' }}
          _starting={{
            marginInlineEnd: fromLg(wide, { base: '0', lg: '-340px' })
          }}
          marginInlineEnd={0}
          transitionDuration='slower'
          transitionProperty='margin-inline-end'
          transitionTimingFunction='ease-in-out'
        >
          {rail}
        </Flex>
      ) : (
        rail
      )}
    </Flex>
  )
}
