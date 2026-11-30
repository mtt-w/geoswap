import type { RefObject } from 'react'
import { AxisChip, surfaceColor } from '@/components/landing/primitives'
import { Tooltip } from '@/components/ui'
import {
  Box,
  Button,
  CloseButton,
  Drawer,
  HStack,
  IconButton,
  Portal,
  Stack,
  Text
} from '@chakra-ui/react'
import { LuScan, LuWaypoints, LuZoomIn } from 'react-icons/lu'

import type { SelectedBulkPoint } from './bulkMap'
import { rowCorners, trackRowStyle, TrackStack } from './railSection'
import { RecordLinks, type RecordLinkTargets } from './recordLinks'

const count = (value: number) => value.toLocaleString('en-US')

const recordLabel = (point: SelectedBulkPoint) =>
  point.sourceIndex === undefined
    ? `Row ${count(point.rowIndex + 1)}`
    : `Record ${count(point.sourceIndex + 1)}`

export interface PointsDrawerProps {
  container: RefObject<HTMLElement | null>
  focusedRow: number | null
  hasPair: (point: SelectedBulkPoint) => boolean
  links: RecordLinkTargets
  onClose: () => void
  onZoomTo: (point: SelectedBulkPoint) => void
  onZoomToArea: () => void
  // Connects a point to its pair (a line on the map, both in view), or, on
  // either card of a connected pair, disconnects it.
  onConnectPair: (point: SelectedBulkPoint) => void
  connectedRow: number | null
  // The connected point's pair, listed directly beneath it.
  pairPoints: SelectedBulkPoint[]
  points: SelectedBulkPoint[]
  // The record's own name: the first value its row holds, such as an id.
  recordName: (rowIndex: number) => string | undefined
  // Every point at the clicked spot; more than are listed for a large cluster.
  total: number
}

// A connected pair's two cards stand in from the track's right edge, so the
// bracket joining them runs on the track's darker background.
const pairCardInset = '15px'

// The dashed bracket joining a connected pair's two "Connect to pair"
// buttons, in two halves, one on each card: the pair card sits directly
// beneath, so each half runs from its button's middle through the 4px gap
// between the cards (TrackStack's gap 1). A button's middle is 18px above
// its card's foot: the card's 6px bottom padding plus half the 24px button.
// Each half starts at its button's right edge (the card's 10px end padding)
// and the line runs down the middle of the cards' 15px inset.
const bracketStyle = {
  position: 'absolute',
  right: '-8px',
  width: '18px',
  borderColor: { base: 'gray.500', _dark: 'gray.400' },
  borderStyle: 'dashed',
  borderWidth: 0,
  borderRightWidth: '1.5px',
  pointerEvents: 'none'
} as const
const bracketHalves = {
  // From the connected card's button down through the gap.
  connected: {
    ...bracketStyle,
    bottom: '-4px',
    height: '22px',
    borderTopWidth: '1.5px',
    borderTopRightRadius: 'sm'
  },
  // From the pair card's top down to its button.
  pair: {
    ...bracketStyle,
    top: 0,
    bottom: '18px',
    borderBottomWidth: '1.5px',
    borderBottomRightRadius: 'sm'
  }
} as const

// The points at a clicked spot, or the one record shown from another view,
// in a drawer inset in the map, which stays usable beside it.
export const PointsDrawer = ({
  container,
  focusedRow,
  hasPair,
  links,
  onClose,
  onZoomTo,
  onZoomToArea,
  onConnectPair,
  connectedRow,
  pairPoints,
  points,
  recordName,
  total
}: PointsDrawerProps) => {
  // The rows in order, with a connected point's pair moved up to sit
  // directly beneath it, joined by the bracket.
  const pairRows = new Set(pairPoints.map(({ rowIndex }) => rowIndex))
  const connected = points.find(({ rowIndex }) => rowIndex === connectedRow)
  const rows: Array<{
    link?: keyof typeof bracketHalves
    point: SelectedBulkPoint
  }> =
    connected && pairPoints.length > 0
      ? points.flatMap((point) =>
          pairRows.has(point.rowIndex)
            ? []
            : point === connected
              ? [
                  { link: 'connected' as const, point },
                  ...pairPoints.map((pair) => ({
                    link: 'pair' as const,
                    point: pair
                  }))
                ]
              : [{ point }]
        )
      : points.map((point) => ({ point }))

  return (
    <Drawer.Root
      closeOnInteractOutside={false}
      contained
      modal={false}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      open={points.length > 0}
      placement={{ base: 'bottom', md: 'end' }}
      preventScroll={false}
      size='xs'
      trapFocus={false}
    >
      <Portal container={container}>
        {/* Inside the map, and only the drawer itself takes the pointer: the
          map around it still pans, zooms, and picks points. */}
        <Drawer.Positioner
          position='absolute'
          boxSize='full'
          pointerEvents='none'
        >
          {/* Styled like the settings rail: a mono section label, then the
            points as raised rows on the soft track, with icon actions. */}
          <Drawer.Content
            width={{ base: 'full', md: '20rem' }}
            maxWidth='full'
            maxHeight={{ base: '60%', md: 'full' }}
            background={surfaceColor}
            borderWidth='1px'
            borderColor='border'
            pointerEvents='auto'
          >
            <Drawer.Header
              gap={1}
              borderBottom='1px solid {colors.border}'
              paddingY={2}
              paddingStart={4}
              paddingEnd={2}
            >
              <Drawer.Title
                flex={1}
                color='fg.muted'
                fontFamily='mono'
                fontSize='xs'
                fontWeight='normal'
                letterSpacing='0.06em'
                textTransform='uppercase'
              >
                {total === 1 ? 'Point' : `${count(total)} points here`}
              </Drawer.Title>
              {points.length > 1 ? (
                <Button onClick={onZoomToArea} size='2xs' variant='ghost'>
                  <LuScan />
                  Zoom to all
                </Button>
              ) : null}
              <Drawer.CloseTrigger asChild position='static'>
                <CloseButton size='2xs' />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Drawer.Body padding={2.5}>
              <TrackStack>
                {rows.map(({ link, point }, index) => {
                  const name = recordName(point.rowIndex)
                  const linked = link !== undefined

                  return (
                    <Stack
                      key={point.rowIndex}
                      position='relative'
                      {...trackRowStyle(true)}
                      {...rowCorners(index, rows.length, 'md')}
                      alignItems='stretch'
                      gap={1}
                      marginRight={linked ? pairCardInset : undefined}
                      // The record in focus across the views is outlined.
                      {...(point.rowIndex === focusedRow
                        ? { boxShadow: 'inset 0 0 0 1px {colors.blue.solid}' }
                        : null)}
                    >
                      <HStack gap={2}>
                        <Text
                          flexShrink={0}
                          fontSize='13px'
                          fontWeight='medium'
                        >
                          {recordLabel(point)}
                        </Text>
                        <Text flex={1} color='fg.muted' fontSize='xs' truncate>
                          {name}
                        </Text>
                        {/* Only a reading of an ambiguous pair has an order. */}
                        {point.interpretation === 'n/a' ? null : (
                          <AxisChip kind={point.interpretation} />
                        )}
                      </HStack>
                      <HStack gap={2}>
                        <Text
                          flex={1}
                          color='fg.muted'
                          fontFamily='mono'
                          fontSize='xs'
                          truncate
                        >
                          {point.latitude}, {point.longitude}
                        </Text>
                        <RecordLinks
                          compact
                          links={links}
                          rowIndex={point.rowIndex}
                        />
                        <Tooltip content='Zoom to'>
                          <IconButton
                            color='fg.muted'
                            aria-label='Zoom to'
                            onClick={() => onZoomTo(point)}
                            size='2xs'
                            variant='ghost'
                          >
                            <LuZoomIn />
                          </IconButton>
                        </Tooltip>
                        {hasPair(point) ? (
                          <Tooltip
                            content={
                              linked ? 'Disconnect pair' : 'Connect to pair'
                            }
                          >
                            <IconButton
                              color={linked ? 'fg' : 'fg.muted'}
                              aria-label='Connect to pair'
                              aria-pressed={linked}
                              onClick={() => onConnectPair(point)}
                              size='2xs'
                              variant={linked ? 'subtle' : 'ghost'}
                            >
                              <LuWaypoints />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                      </HStack>
                      {link ? <Box {...bracketHalves[link]} /> : null}
                    </Stack>
                  )
                })}
              </TrackStack>
              {total > points.length ? (
                <Text
                  paddingTop={2.5}
                  color='fg.muted'
                  fontSize='xs'
                  paddingX={1}
                >
                  Showing {count(points.length)} of {count(total)}. Zoom in to
                  narrow them down.
                </Text>
              ) : null}
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
