import { Tooltip } from '@/components/ui'
import {
  coordinateOutputOrders,
  isOrderedPairFormat,
  type CoordinateOutputOrder
} from '@/lib/bulk/constants'
import { Button, Checkbox, Flex, Span, type FlexProps } from '@chakra-ui/react'

import type { BulkFormatOption, FormatSelections } from './bulkFormTypes'
import type { FormatDragHandlers } from './formatDrag'
import { trackRowStyle } from './railSection'

interface FormatRowProps extends FlexProps {
  // Click and drag across rows to set several at once.
  dragHandlers: FormatDragHandlers
  format: BulkFormatOption
  onFormatCheckedChange: (format: string, checked: boolean) => void
  onOutputOrderCheckedChange: (
    format: string,
    order: CoordinateOutputOrder,
    checked: boolean
  ) => void
  selection: FormatSelections[string]
}

// Y, X (latitude first) is lime and X, Y blue, as everywhere else. Each on
// toggle's edge is the same step of its palette, so the two read alike.
const orderToggles: Record<
  CoordinateOutputOrder,
  {
    badge: string
    color: 'blue' | 'lime'
    edge: { base: string; _dark: string }
    label: string
  }
> = {
  yx: {
    badge: 'Y, X',
    color: 'lime',
    edge: { base: 'lime.300', _dark: 'lime.700' },
    label: 'Latitude, Longitude'
  },
  xy: {
    badge: 'X, Y',
    color: 'blue',
    edge: { base: 'blue.300', _dark: 'blue.700' },
    label: 'Longitude, Latitude'
  }
}

// The pair formats share their row with two order toggles, so they use the
// homepage converter's shorter names; the full name is their tooltip.
const pairLabels: Record<string, string> = {
  DD: 'Decimal Degrees',
  DDM: 'Deg Dec Min',
  DMS: 'Deg Min Sec',
  PDDM: 'Packed DDM',
  PDMS: 'Packed DMS'
}

// One output format: a checkbox row with the column code and its name, plus
// a Y, X / X, Y toggle pair for the formats that write a pair in either
// order. The pair sits on the segmented controls' track: an order that is on
// fills in its colour, one that is off stays a muted label. With one order on,
// the checkbox is indeterminate; an off format's toggles still work, turning
// the format on with just that order.
export const FormatRow = ({
  dragHandlers,
  format,
  onFormatCheckedChange,
  onOutputOrderCheckedChange,
  selection,
  ...corners
}: FormatRowProps) => {
  const checked = selection !== undefined
  const selectedOrders = Array.isArray(selection) ? selection : []
  const isPair = isOrderedPairFormat(format.value)
  const someOrders =
    isPair && selectedOrders.length < coordinateOutputOrders.length

  return (
    <Flex {...trackRowStyle(checked)} {...corners}>
      <Checkbox.Root
        flex={1}
        userSelect='none'
        checked={checked && someOrders ? 'indeterminate' : checked}
        colorPalette='blue'
        onCheckedChange={(details) =>
          onFormatCheckedChange(format.value, details.checked === true)
        }
        size='sm'
        {...dragHandlers}
      >
        <Checkbox.HiddenInput aria-label={`${format.value} output format`} />
        <Checkbox.Control />
        {/* The pair formats' short names show the full name on hover. */}
        <Tooltip content={format.label} disabled={!isPair}>
          <Checkbox.Label alignItems='center' gap={2} display='flex'>
            <Span
              flexShrink={0}
              width='12'
              color='fg.muted'
              fontFamily='mono'
              fontSize='xs'
              fontWeight='normal'
            >
              {format.value}
            </Span>
            <Span fontSize='xs' fontWeight='normal' whiteSpace='nowrap'>
              {pairLabels[format.value] ?? format.label}
            </Span>
          </Checkbox.Label>
        </Tooltip>
      </Checkbox.Root>
      {isPair ? (
        <Flex
          flexShrink={0}
          gap={0.5}
          padding={0.5}
          // Between the track and a raised row, so it shows on either.
          background={{ base: 'gray.200/60', _dark: 'gray.900' }}
          aria-label={`${format.value} pair orders`}
          role='group'
          rounded='md'
        >
          {coordinateOutputOrders.map((order) => {
            const toggle = orderToggles[order]
            const on = selectedOrders.includes(order)

            return (
              <Button
                key={order}
                height='4.5'
                color={on ? undefined : 'fg.subtle'}
                fontFamily='mono'
                borderColor={on ? toggle.edge : 'transparent'}
                _hover={{
                  background: on
                    ? { base: 'colorPalette.200', _dark: 'colorPalette.950' }
                    : { base: 'gray.300/60', _dark: 'gray.800' }
                }}
                aria-label={`${format.value} - ${toggle.label}`}
                aria-pressed={on}
                colorPalette={on ? toggle.color : 'gray'}
                onClick={() =>
                  onOutputOrderCheckedChange(format.value, order, !on)
                }
                paddingX={2}
                rounded='sm'
                size='2xs'
                variant={on ? 'subtle' : 'ghost'}
              >
                {toggle.badge}
              </Button>
            )
          })}
        </Flex>
      ) : null}
    </Flex>
  )
}
