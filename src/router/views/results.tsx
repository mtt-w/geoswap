import 'maplibre-gl/dist/maplibre-gl.css'

import { PageWrapper } from '@/components/layout'
import { ResultColumn } from '@/components/results'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import {
  storeFormatFallback,
  storeSubmitted,
  storeSubmittedValue
} from '@/utils/storage'
import { SimpleGrid, Text } from '@chakra-ui/react'

export const Results = () => {
  const { value: submitted, isLoading: submittedLoading } =
    useStorage(storeSubmitted)
  const { value: inputValue } = useStorage(storeSubmittedValue)
  const { value: fallbackInfo } = useStorage(storeFormatFallback)

  if (submittedLoading || submitted === null) {
    return <Text>Loading...</Text>
  }

  if (!submitted) {
    return (
      <Alert title='No coordinates submitted' status='info'>
        Please enter coordinates to see results.
      </Alert>
    )
  }

  // Handle complete error case (no fallback)
  if ('error' in submitted) {
    return (
      <Alert title='' status='info' variant='surface' colorPalette='orange'>
        {submitted.error.message}
      </Alert>
    )
  }

  // Helper to render fallback alert if applicable
  const FallbackAlert = fallbackInfo ? (
    <Alert
      title='Successful fallback'
      status='info'
      variant='surface'
      size='sm'
    >
      Unable to parse as {fallbackInfo.selectedFormat}, but successfully parsed
      as {fallbackInfo.detectedFormat}.
    </Alert>
  ) : null

  // Handle ambiguous coordinates (both interpretations)
  if ('interpretations' in submitted) {
    const [latLngInterp, lngLatInterp] = submitted.interpretations

    return (
      <PageWrapper>
        {FallbackAlert}
        <SimpleGrid columns={2} gap={4}>
          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={lngLatInterp}
            format={'xy'}
            color='blue'
          />

          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={latLngInterp}
            format={'yx'}
            color='lime'
          />
        </SimpleGrid>
      </PageWrapper>
    )
  }

  // Handle single unambiguous result - show only one column
  // Use the order from the parsed result to determine format and color
  const format = submitted.order === 'lng,lat' ? 'xy' : 'yx'
  const color = format === 'xy' ? 'blue' : 'lime'

  return (
    <PageWrapper>
      {FallbackAlert}
      <ResultColumn
        inputValue={inputValue || ''}
        interpretation={submitted}
        format={format}
        color={color}
        layout='split'
      />
    </PageWrapper>
  )
}
