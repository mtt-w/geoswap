import {
  createListCollection,
  Field,
  Portal,
  Select,
  SimpleGrid,
  Span,
  Switch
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
    <SimpleGrid gap={4} columns={{ base: 1, md: 2, lg: 1 }}>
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
        <Switch.Label
          flexDirection='column'
          display='flex'
          flex={1}
          gap={0.5}
          lineHeight='short'
          cursor='pointer'
        >
          <Span fontSize='sm' fontWeight='medium'>
            Pad decimal places
          </Span>
          <Span color='fg.muted' fontSize='sm' fontWeight='normal'>
            Shows trailing zeros up to the selected precision.
          </Span>
        </Switch.Label>
        <Switch.Control />
      </Switch.Root>
    </SimpleGrid>
  )
}
