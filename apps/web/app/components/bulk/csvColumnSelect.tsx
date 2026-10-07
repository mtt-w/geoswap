import { Field, Portal, Select, type ListCollection } from '@chakra-ui/react'

interface ColumnOption {
  label: string
  value: string
}

interface CsvColumnSelectProps {
  collection: ListCollection<ColumnOption>
  helperText?: string
  label: string
  name: string
  onValueChange: (value: string) => void
  optional?: boolean
  placeholder: string
  value: string
}

export const CsvColumnSelect = ({
  collection,
  helperText,
  label,
  name,
  onValueChange,
  optional = false,
  placeholder,
  value
}: CsvColumnSelectProps) => {
  return (
    <Field.Root required={!optional}>
      <Field.Label>{label}</Field.Label>
      <Select.Root
        collection={collection}
        name={name}
        onValueChange={(details) => onValueChange(details.value[0] ?? '')}
        value={value ? [value] : []}
      >
        <Select.HiddenSelect />
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder={placeholder} />
          </Select.Trigger>
          <Select.IndicatorGroup>
            {optional && value ? <Select.ClearTrigger /> : null}
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content>
              {collection.items.map((item) => (
                <Select.Item item={item} key={item.value}>
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
      {helperText ? <Field.HelperText>{helperText}</Field.HelperText> : null}
    </Field.Root>
  )
}
