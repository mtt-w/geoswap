import { useContext } from 'react'
import type { ErrorRowMode, FormatErrorMode } from '@/lib/bulk/constants'
import {
  createListCollection,
  Field,
  Portal,
  Select,
  type ListCollection
} from '@chakra-ui/react'

import { fieldLabelStyle, RailPortalContext, RailSection } from './railSection'

interface ErrorHandlingStepProps {
  errorRows: ErrorRowMode
  formatErrors: FormatErrorMode
  onErrorRowsChange: (mode: ErrorRowMode) => void
  onFormatErrorsChange: (mode: FormatErrorMode) => void
}

const errorRowOptions = createListCollection({
  items: [
    { value: 'all', label: 'Include all error rows' },
    { value: 'failed-inputs', label: 'Omit failed alternatives' },
    { value: 'none', label: 'Omit all error rows' }
  ] satisfies Array<{ value: ErrorRowMode; label: string }>
})

const errorRowNotes: Record<ErrorRowMode, string> = {
  all: 'Every conversion attempt, including failed readings.',
  'failed-inputs': 'Errors only for inputs with no successful reading.',
  none: 'Successful results only.'
}

const formatErrorOptions = createListCollection({
  items: [
    { value: 'reason', label: 'Show the reason' },
    { value: 'blank', label: 'Leave the cell empty' }
  ] satisfies Array<{ value: FormatErrorMode; label: string }>
})

const formatErrorNotes: Record<FormatErrorMode, string> = {
  reason:
    'A format that cannot hold the point says so, like UTM near the poles: “Not supported (outside UTM limits)”.',
  blank:
    'A format that cannot hold the point, like UTM near the poles, is left empty.'
}

interface ModeFieldProps<Mode extends string> {
  collection: ListCollection<{ value: Mode; label: string }>
  label: string
  name: string
  note: string
  onValueChange: (mode: Mode) => void
  value: Mode
}

const ModeField = <Mode extends string>({
  collection,
  label,
  name,
  note,
  onValueChange,
  value
}: ModeFieldProps<Mode>) => (
  <Field.Root>
    <Field.Label {...fieldLabelStyle}>{label}</Field.Label>
    <Select.Root
      collection={collection}
      name={name}
      onValueChange={(details) => {
        const [next] = details.value
        if (next) onValueChange(next as Mode)
      }}
      size='sm'
      value={[value]}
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
      <Portal container={useContext(RailPortalContext)}>
        <Select.Positioner>
          <Select.Content>
            {collection.items.map((option) => (
              <Select.Item item={option} key={option.value}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
    </Select.Root>
    <Field.HelperText fontSize='xs'>{note}</Field.HelperText>
  </Field.Root>
)

// What the files keep when a reading fails, and what a cell holds when its
// format cannot represent the point.
export const ErrorHandlingStep = ({
  errorRows,
  formatErrors,
  onErrorRowsChange,
  onFormatErrorsChange
}: ErrorHandlingStepProps) => (
  <RailSection label='Error handling'>
    <ModeField
      collection={errorRowOptions}
      label='Failed readings'
      name='errorRows'
      note={`${errorRowNotes[errorRows]} GeoJSON only ever holds rows with a point.`}
      onValueChange={onErrorRowsChange}
      value={errorRows}
    />
    <ModeField
      collection={formatErrorOptions}
      label='Unsupported formats'
      name='formatErrors'
      note={formatErrorNotes[formatErrors]}
      onValueChange={onFormatErrorsChange}
      value={formatErrors}
    />
  </RailSection>
)
