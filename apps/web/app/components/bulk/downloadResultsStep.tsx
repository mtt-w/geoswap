import type { ReactNode } from 'react'
import type { BulkOutputFormat, ErrorRowMode } from '@/lib/bulk/constants'
import {
  createListCollection,
  Field,
  Icon,
  Portal,
  Select,
  SimpleGrid,
  Span,
  Switch
} from '@chakra-ui/react'
import { LuBraces, LuFileSpreadsheet } from 'react-icons/lu'

import { RailSection } from './railSection'

interface DownloadResultsStepProps {
  errorRows: ErrorRowMode
  onErrorRowsChange: (mode: ErrorRowMode) => void
  onOutputCheckedChange: (output: BulkOutputFormat, checked: boolean) => void
  outputs: BulkOutputFormat[]
}

const outputOptions: Array<{
  description: string
  icon: ReactNode
  label: string
  value: BulkOutputFormat
}> = [
  {
    value: 'csv',
    label: 'CSV',
    description: 'Original columns plus each selected conversion',
    icon: <LuFileSpreadsheet />
  },
  {
    value: 'geojson',
    label: 'GeoJSON',
    description: 'Point features with conversions in properties',
    icon: <LuBraces />
  }
]

const errorRowOptions = createListCollection({
  items: [
    { value: 'all', label: 'Include all error rows' },
    { value: 'failed-inputs', label: 'Omit failed alternatives' },
    { value: 'none', label: 'Omit all error rows' }
  ] satisfies Array<{ value: ErrorRowMode; label: string }>
})

export const DownloadResultsStep = ({
  errorRows,
  onErrorRowsChange,
  onOutputCheckedChange,
  outputs
}: DownloadResultsStepProps) => {
  return (
    <RailSection
      description='Choose the files to create and which error rows they keep.'
      step={3}
      title='Outputs'
    >
      <SimpleGrid gap={4} columns={{ base: 1, md: 2, lg: 1 }}>
        {outputOptions.map((option) => (
          <Switch.Root
            key={option.value}
            alignItems='center'
            checked={outputs.includes(option.value)}
            colorPalette='blue'
            display='flex'
            gap={3}
            justifyContent='space-between'
            onCheckedChange={(details) =>
              onOutputCheckedChange(option.value, details.checked === true)
            }
          >
            <Switch.HiddenInput aria-label={`${option.label} download`} />
            <Icon flexShrink={0} boxSize={4} color='blue.fg'>
              {option.icon}
            </Icon>
            <Switch.Label
              flexDirection='column'
              display='flex'
              flex={1}
              gap={0.5}
              lineHeight='short'
              cursor='pointer'
            >
              <Span fontSize='sm' fontWeight='medium'>
                {option.label}
              </Span>
              <Span color='fg.muted' fontSize='sm' fontWeight='normal'>
                {option.description}
              </Span>
            </Switch.Label>
            <Switch.Control />
          </Switch.Root>
        ))}
      </SimpleGrid>
      <Field.Root>
        <Field.Label>Error rows</Field.Label>
        <Select.Root
          collection={errorRowOptions}
          name='errorRows'
          onValueChange={(details) =>
            onErrorRowsChange((details.value[0] ?? 'all') as ErrorRowMode)
          }
          value={[errorRows]}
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
                {errorRowOptions.items.map((option) => (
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
          {errorRows === 'all'
            ? 'Keep every conversion attempt, including failed interpretations.'
            : errorRows === 'failed-inputs'
              ? 'Keep errors only for inputs with no successful interpretation.'
              : 'Download successful results only. Inputs with no successful interpretation are omitted.'}
        </Field.HelperText>
      </Field.Root>
    </RailSection>
  )
}
