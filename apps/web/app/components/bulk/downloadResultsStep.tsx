import type { ReactNode } from 'react'
import type { BulkOutputFormat } from '@/lib/bulk/constants'
import {
  Box,
  HStack,
  Icon,
  SimpleGrid,
  Span,
  Stack,
  Switch
} from '@chakra-ui/react'
import { LuBraces, LuFileSpreadsheet } from 'react-icons/lu'

import { SectionCard } from './sectionCard'

interface DownloadResultsStepProps {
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

export const DownloadResultsStep = ({
  onOutputCheckedChange,
  outputs
}: DownloadResultsStepProps) => {
  return (
    <SectionCard
      description='Select one or both downloadable file types.'
      step={4}
      title='Download results'
    >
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
    </SectionCard>
  )
}
