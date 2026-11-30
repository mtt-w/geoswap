import { lazy, Suspense, useRef } from 'react'
import { AxisChip, sunkenColor } from '@/components/landing/primitives'
import { cooperativeGestureStyles } from '@/components/maps'
import { useColorMode } from '@/components/ui'
import type { BulkMapPoints } from '@/lib/bulk/mapPoints'
import {
  Box,
  Circle,
  ClientOnly,
  Flex,
  HStack,
  Skeleton,
  Text
} from '@chakra-ui/react'
import { MapAttributionInfoTip } from '@geoswap/ui'

import type { RecordLinkTargets } from './recordLinks'
import type { RecordField } from './workbenchModel'

// maplibre touches browser APIs, so the map is lazy-loaded client-side and
// only once the Map tab is opened.
const BulkMap = lazy(() => import('./bulkMap'))

// Marker colors, each labelled with the same axis chip as the table.
const legend = [
  { color: 'blue.500', kind: 'xy' },
  { color: 'lime.500', kind: 'yx' },
  { color: 'gray.400', kind: 'n/a' }
] as const

const overlayStyles = {
  background: { base: 'white/85', _dark: 'gray.900/85' },
  border: '1px solid',
  borderColor: 'border',
  backdropFilter: 'blur(4px)',
  rounded: 'md'
} as const

interface BulkMapPanelProps {
  fieldsForRow: (rowIndex: number) => RecordField[]
  // The row in focus across the views: its point is listed in the drawer.
  focusedRow: number | null
  links: RecordLinkTargets
  map: BulkMapPoints
  onFocusRow: (rowIndex: number | null) => void
  // Which records the points come from, badged in the bottom corner.
  scope: string
}

// The map fills its panel, with its zoom controls in the top corner, its
// legend along the bottom, and the scope in the bottom corner, like the
// Convert page's datum badge.
export const BulkMapPanel = ({
  fieldsForRow,
  focusedRow,
  links,
  map,
  onFocusRow,
  scope
}: BulkMapPanelProps) => {
  const { colorMode } = useColorMode()
  const panelRef = useRef<HTMLDivElement>(null)
  const fallback = <Skeleton position='absolute' inset={0} />
  const plotted = map.points.features.length

  return (
    // Isolated, so MapLibre's two-finger overlay stays inside the map.
    <Box
      ref={panelRef}
      position='relative'
      flex={1}
      overflow='hidden'
      background={sunkenColor}
      // A container, so the legend can place itself by the map's own width.
      css={{ ...cooperativeGestureStyles, containerType: 'inline-size' }}
      isolation='isolate'
    >
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <BulkMap
            key={colorMode}
            colorMode={colorMode}
            container={panelRef}
            focusedRow={focusedRow}
            links={links}
            onFocusRow={onFocusRow}
            points={map.points}
            recordName={(rowIndex) =>
              fieldsForRow(rowIndex).find((field) => field.value)?.value
            }
          />
        </Suspense>
      </ClientOnly>
      {/* Centred along the bottom, between the scope badge and the map
          credits. Where the map is too narrow for all three in a row, it
          sits above them instead. */}
      <Flex
        position='absolute'
        zIndex={3}
        bottom={1.5}
        justifyContent='center'
        flexWrap='wrap'
        rowGap={1}
        columnGap={3}
        width='fit-content'
        fontSize='xs'
        css={{ '@container (max-width: 920px)': { bottom: 9 } }}
        insetX={2}
        marginX='auto'
        paddingX={2.5}
        paddingY={1.5}
        {...overlayStyles}
      >
        {legend.map((item) => (
          <HStack key={item.kind} gap={1.5}>
            <Circle background={item.color} size={2.5} />
            {item.kind === 'n/a' ? (
              <Text>No pair order</Text>
            ) : (
              <AxisChip kind={item.kind} />
            )}
          </HStack>
        ))}
        {/* Points, not records: a record kept in both orders plots twice. */}
        <Text color='fg.muted'>
          {plotted.toLocaleString('en-US')} {plotted === 1 ? 'point' : 'points'}{' '}
          plotted
          {map.unplottedCount > 0
            ? ` · ${map.unplottedCount.toLocaleString('en-US')} could not be plotted`
            : ''}
        </Text>
      </Flex>
      <Text
        position='absolute'
        zIndex={3}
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
        {scope}
      </Text>
      <MapAttributionInfoTip />
    </Box>
  )
}
