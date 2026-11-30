import type { BulkOutputFormat } from '@/lib/bulk/constants'
import { Span, Switch } from '@chakra-ui/react'

import {
  RailSection,
  rowCorners,
  trackRowStyle,
  TrackStack
} from './railSection'

interface DownloadResultsStepProps {
  onOutputCheckedChange: (output: BulkOutputFormat, checked: boolean) => void
  outputs: BulkOutputFormat[]
}

const outputOptions: Array<{
  description: string
  label: string
  value: BulkOutputFormat
}> = [
  {
    value: 'csv',
    label: 'CSV',
    description: 'Your columns plus the conversions'
  },
  {
    value: 'geojson',
    label: 'GeoJSON',
    description: 'Points with the conversions'
  }
]

// Which files to build.
export const DownloadResultsStep = ({
  onOutputCheckedChange,
  outputs
}: DownloadResultsStepProps) => (
  <RailSection label='Download file types'>
    <TrackStack>
      {outputOptions.map((option, index) => (
        <Switch.Root
          key={option.value}
          {...trackRowStyle(outputs.includes(option.value))}
          {...rowCorners(index, outputOptions.length, 'md')}
          justifyContent='space-between'
          display='flex'
          checked={outputs.includes(option.value)}
          colorPalette='blue'
          onCheckedChange={(details) =>
            onOutputCheckedChange(option.value, details.checked === true)
          }
          size='sm'
        >
          <Switch.HiddenInput aria-label={`${option.label} download`} />
          <Switch.Label alignItems='baseline' gap={2} display='flex'>
            <Span fontSize='13px' fontWeight='medium'>
              {option.label}
            </Span>
            <Span color='fg.muted' fontSize='xs' fontWeight='normal'>
              {option.description}
            </Span>
          </Switch.Label>
          <Switch.Control />
        </Switch.Root>
      ))}
    </TrackStack>
  </RailSection>
)
