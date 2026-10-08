import type { ReactNode } from 'react'
import type { BulkOutputFormat, ErrorRowMode } from '@/lib/bulk/constants'
import {
  Box,
  createListCollection,
  Field,
  HStack,
  Icon,
  Portal,
  Select,
  SimpleGrid,
  Span,
  Stack,
  Switch
} from '@chakra-ui/react'
import { LuBraces, LuFileSpreadsheet } from 'react-icons/lu'

import { SectionCard } from './sectionCard'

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
    <SectionCard
      description='Select one or both downloadable file types.'
      step={4}
      title='Download results'
    >
      <Stack gap={4}>
        <SimpleGrid gap={3} columns={{ base: 1, md: 2 }}>
          {outputOptions.map((option) => (
            <Box
              key={option.value}
              padding={4}
              background='bg.muted'
              borderWidth='1px'
              borderColor='border'
              rounded='xl'
            >
              <Switch.Root
                checked={outputs.includes(option.value)}
                colorPalette='blue'
                display='flex'
                gap={3}
                justifyContent='space-between'
                onCheckedChange={(details) =>
                  onOutputCheckedChange(option.value, details.checked === true)
                }
              >
                <Switch.Label cursor='pointer' flex={1}>
                  <HStack
                    as='span'
                    alignItems='flex-start'
                    gap={3}
                    textAlign='left'
                  >
                    <Icon marginTop={0.5} color='blue.fg' fontSize='lg'>
                      {option.icon}
                    </Icon>
                    <Stack as='span' gap={0}>
                      <Span fontWeight='semibold'>{option.label}</Span>
                      <Span color='fg.muted' fontSize='sm'>
                        {option.description}
                      </Span>
                    </Stack>
                  </HStack>
                </Switch.Label>
                <Switch.HiddenInput aria-label={`${option.label} download`} />
                <Switch.Control />
              </Switch.Root>
            </Box>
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
      </Stack>
    </SectionCard>
  )
}
