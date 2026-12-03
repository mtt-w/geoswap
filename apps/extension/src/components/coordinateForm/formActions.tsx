import { createListCollection, Portal, Select } from '@chakra-ui/react'
import { coordinateFormatOptions, type CoordinateFormat } from '@geoswap/core'
import { surfaceColor } from '@geoswap/ui/converter'

interface FormActionsProps {
  selectedFormat: CoordinateFormat
  onFormatChange: (format: CoordinateFormat) => void
}

const formatOptions = createListCollection({ items: coordinateFormatOptions })

// Reads the input as a chosen format. It follows the input while typing; a
// choice that doesn't fit falls back to the detected format, and the readings
// card says so.
export const FormActions = ({
  selectedFormat,
  onFormatChange
}: FormActionsProps) => (
  <Select.Root
    flexShrink={0}
    width='10rem'
    collection={formatOptions}
    onValueChange={(event) =>
      onFormatChange(event.value[0] as CoordinateFormat)
    }
    positioning={{ placement: 'bottom-end' }}
    size='sm'
    value={selectedFormat === 'Unknown' ? [] : [selectedFormat]}
  >
    <Select.Control>
      <Select.Trigger
        background={surfaceColor}
        aria-label='Coordinate format'
        rounded='md'
      >
        <Select.ValueText
          fontFamily='mono'
          fontSize='13px'
          placeholder='Auto-detect'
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
)
