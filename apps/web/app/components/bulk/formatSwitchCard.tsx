import {
  isOrderedPairFormat,
  type CoordinateOutputOrder
} from '@/lib/bulk/constants'
import {
  Badge,
  Box,
  Checkbox,
  HStack,
  Span,
  Stack,
  Switch
} from '@chakra-ui/react'

import type { BulkFormatOption, FormatSelections } from './bulkFormTypes'

interface FormatSwitchCardProps {
  format: BulkFormatOption
  onFormatCheckedChange: (format: string, checked: boolean) => void
  onOutputOrderCheckedChange: (
    format: string,
    order: CoordinateOutputOrder,
    checked: boolean
  ) => void
  selection: FormatSelections[string]
}

const coordinateOutputOrderOptions: Array<{
  description: string
  label: string
  value: CoordinateOutputOrder
}> = [
  {
    value: 'yx',
    label: 'Latitude, Longitude',
    description: 'Y, X'
  },
  {
    value: 'xy',
    label: 'Longitude, Latitude',
    description: 'X, Y'
  }
]

export const FormatSwitchCard = ({
  format,
  onFormatCheckedChange,
  onOutputOrderCheckedChange,
  selection
}: FormatSwitchCardProps) => {
  const isOrdered = isOrderedPairFormat(format.value)
  const selectedOrders = Array.isArray(selection) ? selection : []
  const checked = selection !== undefined

  return (
    <Box
      background='bg.muted'
      borderWidth='1px'
      borderColor='border'
      rounded='lg'
    >
      <Switch.Root
        colorPalette='blue'
        display='flex'
        gap={3}
        checked={checked}
        justifyContent='space-between'
        onCheckedChange={(details) =>
          onFormatCheckedChange(format.value, details.checked === true)
        }
        size='sm'
        paddingX={3}
        paddingY={2}
      >
        <Switch.Label cursor='pointer' flex={1}>
          <HStack as='span' justifyContent='space-between' width='full'>
            <Span fontSize='sm' fontWeight='medium'>
              {format.label}
            </Span>
            <Badge size='xs'>{format.value}</Badge>
          </HStack>
        </Switch.Label>
        <Switch.HiddenInput aria-label={`${format.value} output format`} />
        <Switch.Control />
      </Switch.Root>

      {isOrdered ? (
        <Stack
          direction={{ base: 'column', sm: 'row', lg: 'column' }}
          gap={{ base: 2, sm: 4, lg: 2 }}
          borderTop='1px solid {colors.border}'
          paddingX={3}
          paddingY={2}
        >
          {coordinateOutputOrderOptions.map((option) => (
            <Checkbox.Root
              checked={selectedOrders.includes(option.value)}
              disabled={!checked}
              key={option.value}
              onCheckedChange={(details) =>
                onOutputOrderCheckedChange(
                  format.value,
                  option.value,
                  details.checked === true
                )
              }
              size='sm'
              variant='subtle'
              colorPalette='gray'
            >
              <Checkbox.HiddenInput
                aria-label={`${format.value} - ${option.label}`}
              />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label width='full'>
                <HStack as='span' gap={1.5}>
                  <Span fontSize='xs'>{option.label}</Span>
                  <Badge
                    colorPalette={option.value === 'yx' ? 'lime' : 'blue'}
                    size='xs'
                  >
                    {option.description}
                  </Badge>
                </HStack>
              </Checkbox.Label>
            </Checkbox.Root>
          ))}
        </Stack>
      ) : null}
    </Box>
  )
}
