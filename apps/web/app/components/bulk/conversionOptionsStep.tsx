import { useMemo } from 'react'
import { formatGroups } from '@/components/landing/heroConverterState'
import { type CoordinateOutputOrder } from '@/lib/bulk/constants'
import type { OrderMode } from '@/lib/bulk/types'
import {
  Button,
  HStack,
  SegmentGroup,
  Span,
  Switch,
  Text
} from '@chakra-ui/react'
import type { BasicPrecisionLevel } from '@geoswap/core'

import {
  allFormatSelections,
  type BulkFormatOption,
  type FormatSelections
} from './bulkFormTypes'
import { useFormatDrag } from './formatDrag'
import { FormatRow } from './formatRow'
import {
  fullWidthSegmentStyle,
  RailSection,
  rowCorners,
  TrackStack
} from './railSection'

interface ConversionOptionsStepProps {
  formatOptions: BulkFormatOption[]
  formatSelections: FormatSelections
  onFormatCheckedChange: (format: string, checked: boolean) => void
  onFormatSelectionsChange: (selections: FormatSelections) => void
  onOrderChange: (order: OrderMode) => void
  onPadDecimalsChange: (checked: boolean) => void
  onPrecisionChange: (precision: BasicPrecisionLevel) => void
  onOutputOrderCheckedChange: (
    format: string,
    order: CoordinateOutputOrder,
    checked: boolean
  ) => void
  order: OrderMode
  padDecimals: boolean
  precision: BasicPrecisionLevel
  showOrderOptions: boolean
}

const orderItems: Array<{ label: string; value: OrderMode }> = [
  { value: 'yx', label: 'Lat, Lng' },
  { value: 'xy', label: 'Lng, Lat' },
  { value: 'both', label: 'Both' }
]

const orderNotes: Record<OrderMode, string> = {
  yx: 'A pair like 31, 29 is read as latitude, longitude.',
  xy: 'A pair like 31, 29 is read as longitude, latitude.',
  both: 'Both readings are kept, and invalid ones are flagged.'
}

const precisionItems: Array<{ label: string; value: BasicPrecisionLevel }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' }
]

const precisionNotes: Record<BasicPrecisionLevel, string> = {
  low: 'Rounded to about 100 m.',
  medium: 'Rounded to about 1 m.',
  high: 'Rounded to about 1 cm.'
}

// How ambiguous pairs are read, the output precision, and which formats to
// write: three rail sections.
export const ConversionOptionsStep = ({
  formatOptions,
  formatSelections,
  onFormatCheckedChange,
  onFormatSelectionsChange,
  onOrderChange,
  onPadDecimalsChange,
  onPrecisionChange,
  onOutputOrderCheckedChange,
  order,
  padDecimals,
  precision,
  showOrderOptions
}: ConversionOptionsStepProps) => {
  // The homepage converter's groups and order; anything else trails after.
  const groups = useMemo(() => {
    const byValue = new Map(
      formatOptions.map((format) => [format.value, format])
    )
    const grouped = formatGroups.map((values) =>
      values.flatMap((value) => byValue.get(value) ?? [])
    )
    const known = new Set(formatGroups.flat())
    const others = formatOptions.filter(({ value }) => !known.has(value))
    return [...grouped, others].filter((group) => group.length > 0)
  }, [formatOptions])
  const dragHandlers = useFormatDrag(formatSelections, onFormatCheckedChange)
  const selectedCount = formatOptions.filter(
    ({ value }) => formatSelections[value] !== undefined
  ).length

  return (
    <>
      {showOrderOptions ? (
        <RailSection label='Ambiguous coordinate handling'>
          <SegmentGroup.Root
            {...fullWidthSegmentStyle}
            aria-label='Ambiguous coordinate handling'
            onValueChange={(details) =>
              onOrderChange(details.value as OrderMode)
            }
            size='sm'
            value={order}
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={orderItems} />
          </SegmentGroup.Root>
          <Text color='fg.muted' fontSize='xs'>
            {orderNotes[order]}
          </Text>
        </RailSection>
      ) : null}

      <RailSection label='Precision'>
        <SegmentGroup.Root
          {...fullWidthSegmentStyle}
          aria-label='Output precision'
          onValueChange={(details) =>
            onPrecisionChange(details.value as BasicPrecisionLevel)
          }
          size='sm'
          value={precision}
        >
          <SegmentGroup.Indicator />
          <SegmentGroup.Items items={precisionItems} />
        </SegmentGroup.Root>
        <Text color='fg.muted' fontSize='xs'>
          {precisionNotes[precision]} Some formats don&apos;t change at every
          level.
        </Text>
        <Switch.Root
          alignItems='center'
          justifyContent='space-between'
          display='flex'
          checked={padDecimals}
          colorPalette='blue'
          onCheckedChange={(details) =>
            onPadDecimalsChange(details.checked === true)
          }
          size='sm'
        >
          <Switch.HiddenInput />
          <Switch.Label fontSize='13px' fontWeight='normal'>
            Pad decimals with trailing zeros
          </Switch.Label>
          <Switch.Control />
        </Switch.Root>
      </RailSection>

      <RailSection
        aside={
          // "All" only appears while some formats are off.
          <HStack gap={2}>
            {selectedCount < formatOptions.length ? (
              <Button
                onClick={() =>
                  onFormatSelectionsChange(allFormatSelections(formatOptions))
                }
                size='2xs'
                type='button'
                variant='ghost'
              >
                Select all
              </Button>
            ) : null}
            <Span color='fg.muted' fontSize='xs'>
              {selectedCount} of {formatOptions.length}
            </Span>
          </HStack>
        }
        label='Formats'
      >
        {groups.map((group) => (
          <TrackStack key={group[0].value}>
            {group.map((format, index) => (
              <FormatRow
                key={format.value}
                dragHandlers={dragHandlers(format.value)}
                format={format}
                onFormatCheckedChange={onFormatCheckedChange}
                onOutputOrderCheckedChange={onOutputOrderCheckedChange}
                selection={formatSelections[format.value]}
                {...rowCorners(index, group.length, 'md')}
              />
            ))}
          </TrackStack>
        ))}
      </RailSection>
    </>
  )
}
