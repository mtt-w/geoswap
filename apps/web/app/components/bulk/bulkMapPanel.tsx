import { lazy, Suspense } from 'react'
import { AxisChip, FmtTag, sunkenColor } from '@/components/landing/primitives'
import { useColorMode } from '@/components/ui'
import type { BulkMapPoints } from '@/lib/bulk/mapPoints'
import {
  Box,
  Button,
  Circle,
  ClientOnly,
  Flex,
  HStack,
  Skeleton,
  Span,
  Stack,
  Text
} from '@chakra-ui/react'
import { MapAttributionInfoTip } from '@geoswap/ui'
import { LuTableProperties } from 'react-icons/lu'

import type { SelectedBulkPoint } from './bulkMap'
import type { RecordField } from './workbenchModel'

// maplibre touches browser APIs, so the map is lazy-loaded client-side and
// only once the Map tab is opened.
const BulkMap = lazy(() => import('./bulkMap'))

// Marker colors, each labelled with the same axis chip as the table and popup.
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
  map: BulkMapPoints
  onViewRow: (rowIndex: number) => void
}

const PointDetails = ({
  fields,
  onViewRow,
  point
}: {
  fields: RecordField[]
  onViewRow: (rowIndex: number) => void
  point: SelectedBulkPoint
}) => (
  <Stack gap={3} padding={3}>
    <HStack gap={2}>
      {point.interpretation === 'n/a' ? (
        <FmtTag colorPalette='gray'>n/a</FmtTag>
      ) : (
        <AxisChip kind={point.interpretation} />
      )}
      <Text fontSize='sm' fontWeight='semibold'>
        {point.sourceIndex === undefined
          ? 'Source record'
          : `Record ${(point.sourceIndex + 1).toLocaleString('en-US')}`}
      </Text>
    </HStack>
    <Text fontFamily='mono' fontSize='sm'>
      {point.latitude}, {point.longitude}
    </Text>
    {fields.length > 0 ? (
      // One truncated line per field; the popup's max width bounds them.
      <Stack as='dl' gap={1} fontSize='xs'>
        {fields.slice(0, 5).map((field) => (
          <Text key={field.name} truncate>
            <Span as='dt' display='inline' color='fg.muted'>
              {field.name}
            </Span>{' '}
            <Span as='dd' display='inline' fontFamily='mono'>
              {field.value || '—'}
            </Span>
          </Text>
        ))}
      </Stack>
    ) : null}
    <Button
      colorPalette='blue'
      onClick={() => onViewRow(point.rowIndex)}
      size='xs'
      variant='outline'
    >
      <LuTableProperties />
      View row
    </Button>
  </Stack>
)

export const BulkMapPanel = ({
  fieldsForRow,
  map,
  onViewRow
}: BulkMapPanelProps) => {
  const { colorMode } = useColorMode()
  const fallback = <Skeleton position='absolute' inset={0} />
  const plotted = map.points.features.length

  return (
    <Box
      position='relative'
      overflow='hidden'
      height='full'
      background={sunkenColor}
      borderWidth='1px'
      borderColor='border'
      css={{
        '& .maplibregl-popup-content': {
          padding: 0,
          color: 'fg',
          background: 'bg.panel',
          borderWidth: '1px',
          borderColor: 'border',
          borderRadius: 'lg',
          boxShadow: 'lg'
        },
        '& .maplibregl-popup-anchor-bottom .maplibregl-popup-tip': {
          borderTopColor: 'bg.panel'
        },
        '& .maplibregl-popup-close-button': {
          color: 'fg.muted',
          fontSize: 'md',
          paddingX: 2
        }
      }}
      rounded='lg'
    >
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <BulkMap
            key={colorMode}
            colorMode={colorMode}
            points={map.points}
            renderPopup={(point) => (
              <PointDetails
                fields={fieldsForRow(point.rowIndex)}
                onViewRow={onViewRow}
                point={point}
              />
            )}
          />
        </Suspense>
      </ClientOnly>
      <Flex
        position='absolute'
        zIndex={3}
        top={2}
        left={2}
        flexWrap='wrap'
        rowGap={1}
        columnGap={3}
        maxWidth='calc(100% - 1rem)'
        fontSize='xs'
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
      <MapAttributionInfoTip />
    </Box>
  )
}
