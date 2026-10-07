import {
  Box,
  createListCollection,
  Field,
  Portal,
  Select,
  SimpleGrid,
  Switch,
  Text
} from '@chakra-ui/react'
import type { BasicPrecisionLevel } from '@geoswap/core'

interface FormattingOptionsProps {
  onPadDecimalsChange: (checked: boolean) => void
  onPrecisionChange: (precision: BasicPrecisionLevel) => void
  padDecimals: boolean
  precision: BasicPrecisionLevel
}

const precisionOptions = createListCollection({
  items: [
    { value: 'low', label: 'Low (~100m)' },
    { value: 'medium', label: 'Medium (~1m)' },
    { value: 'high', label: 'High (~1cm)' }
  ] satisfies Array<{ value: BasicPrecisionLevel; label: string }>
})

export const FormattingOptions = ({
  onPadDecimalsChange,
  onPrecisionChange,
  padDecimals,
  precision
}: FormattingOptionsProps) => {
  return (
    <SimpleGrid gap={4} columns={{ base: 1, md: 2 }}>
      <Field.Root>
        <Field.Label>Output precision</Field.Label>
        <Select.Root
          collection={precisionOptions}
          name='precision'
          onValueChange={(details) =>
            onPrecisionChange(
              (details.value[0] ?? 'medium') as BasicPrecisionLevel
            )
          }
          value={[precision]}
        >
          <Select.HiddenSelect />
          <Select.Control>
            <Select.Trigger>
              <Select.ValueText />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Select.Positioner>
              <Select.Content>
                {precisionOptions.items.map((option) => (
                  <Select.Item item={option} key={option.value}>
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Positioner>
          </Portal>
        </Select.Root>
        <Field.HelperText>
          Some formats may not change at every precision level.
        </Field.HelperText>
      </Field.Root>

      <Switch.Root
        alignItems='center'
        checked={padDecimals}
        colorPalette='blue'
        display='flex'
        gap={3}
        justifyContent='space-between'
        onCheckedChange={(details) =>
          onPadDecimalsChange(details.checked === true)
        }
      >
        <Switch.HiddenInput />
        <Switch.Label cursor='pointer' flex={1}>
          <Box as='span' display='block'>
            <Text as='span' display='block' fontWeight='medium'>
              Pad decimal places
            </Text>
            <Text as='span' display='block' color='fg.muted' fontSize='sm'>
              Shows trailing zeros up to the selected precision.
            </Text>
          </Box>
        </Switch.Label>
        <Switch.Control />
      </Switch.Root>
    </SimpleGrid>
  )
}
