import { LightMode } from '@/components/ui'
import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import {
  Button,
  createListCollection,
  Group,
  Portal,
  Select
} from '@chakra-ui/react'

interface FormActionsProps {
  inline?: boolean
  isValid: boolean
  coordinateValue: string
  detectedFormat: CoordinateFormat
  selectedFormat: CoordinateFormat
  onFormatChange: (format: CoordinateFormat) => void
}

const formatOptions = createListCollection({
  items: [
    { label: 'DD', value: 'DD' },
    { label: 'DDM', value: 'DDM' },
    { label: 'DMS', value: 'DMS' },
    { label: 'Packed DDM', value: 'DDM_PACKED' },
    { label: 'Packed DMS', value: 'DMS_PACKED' },
    { label: 'UTM', value: 'UTM' },
    { label: 'MGRS', value: 'MGRS' },
    { label: 'USNG', value: 'USNG' },
    { label: 'Maidenhead', value: 'Maidenhead' },
    { label: 'ECEF', value: 'ECEF' },
    { label: 'Geohash', value: 'Geohash' },
    { label: 'GARS', value: 'GARS' },
    { label: 'GEOREF', value: 'GEOREF' },
    { label: 'GeoJSON', value: 'GeoJSON' },
    { label: 'WKT', value: 'WKT' }
  ]
})

export const FormActions = (props: FormActionsProps) => {
  return (
    <Group
      gap={1}
      position={'absolute'}
      right={2}
      bottom={props.inline ? 1.5 : 2}
    >
      <LightMode>
        <Select.Root
          collection={formatOptions}
          minW={'70px'}
          size={'xs' as const}
          variant={'outline'}
          value={
            props.selectedFormat !== 'Unknown' ? [props.selectedFormat] : []
          }
          onValueChange={(e) =>
            props.onFormatChange(e.value[0] as CoordinateFormat)
          }
          positioning={{
            strategy: 'fixed',
            placement: 'bottom-end',
            overlap: true
          }}
          fontSize={'sm'}
          fontWeight={'medium'}
        >
          <Select.Control>
            <Select.Trigger borderRadius={'md'} minH={6} bg={'bg'}>
              <Select.ValueText placeholder='Format' />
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
      </LightMode>
      <Button
        colorPalette={'blue'}
        size={'2xs'}
        borderRadius={'md'}
        disabled={!props.isValid}
        // hidden={props.coordinateInputValue.length === 0}
        type='submit'
      >
        Submit
      </Button>
    </Group>
  )
}
