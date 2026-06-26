import 'maplibre-gl/dist/maplibre-gl.css'

import { PageWrapper } from '@/components/layout'
import { ResultColumn } from '@/components/results'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { getEffectivePrecision, normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import { SimpleGrid, Text } from '@chakra-ui/react'

export const Results = () => {
  const { value: submitted, isLoading: submittedLoading } =
    useStorage(storeSubmitted)
  const { value: inputValue } = useStorage(storeSubmittedValue)
  const { value: fallbackInfo } = useStorage(storeFormatFallback)
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)
  const precision = getEffectivePrecision(settings)
  const displayResult = submitted

  if (submittedLoading || displayResult === null) {
    return (
      <PageWrapper>
        <Text>Loading...</Text>
      </PageWrapper>
    )
  }

  if (!displayResult) {
    return (
      <PageWrapper>
        <Alert title='No coordinates submitted' status='info' maxW={'500px'}>
          Please enter coordinates to see results.
        </Alert>
      </PageWrapper>
    )
  }

  // Handle complete error case (no fallback)
  if ('error' in displayResult) {
    return (
      <PageWrapper>
        <Alert
          maxW={'500px'}
          status='warning'
          variant='surface'
          colorPalette='orange'
        >
          {displayResult.error.message}
        </Alert>
      </PageWrapper>
    )
  }

  // Helper to render fallback alert if applicable
  const FallbackAlert = fallbackInfo ? (
    <Alert title='Successful fallback' status='info' variant='surface'>
      Unable to parse as {fallbackInfo.selectedFormat}, but successfully parsed
      as {fallbackInfo.detectedFormat}.
    </Alert>
  ) : null

  // Handle ambiguous coordinates (both interpretations)
  if ('interpretations' in displayResult) {
    const [latLngInterp, lngLatInterp] = displayResult.interpretations

    return (
      <PageWrapper justifyContent={'start'}>
        {FallbackAlert}
        <SimpleGrid gap={4} width={'full'} columns={2}>
          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={lngLatInterp}
            format={'xy'}
            color='blue'
            outputFormats={settings.outputFormats}
            preferredCoordinateOrder={settings.coordinateOrder}
            ecefPrecision={precision.ecef}
            padDecimals={settings.padDecimals}
            decimalPrecision={precision.decimal}
          />

          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={latLngInterp}
            format={'yx'}
            color='lime'
            outputFormats={settings.outputFormats}
            preferredCoordinateOrder={settings.coordinateOrder}
            ecefPrecision={precision.ecef}
            padDecimals={settings.padDecimals}
            decimalPrecision={precision.decimal}
          />
        </SimpleGrid>
      </PageWrapper>
    )
  }

  // Handle single unambiguous result - show only one column
  // Use the order from the parsed result to determine format and color
  const format = displayResult.order === 'lng,lat' ? 'xy' : 'yx'
  const color = format === 'xy' ? 'blue' : 'lime'

  return (
    <PageWrapper justifyContent={'start'}>
      {FallbackAlert}
      <ResultColumn
        inputValue={inputValue || ''}
        interpretation={displayResult}
        format={format}
        color={color}
        outputFormats={settings.outputFormats}
        preferredCoordinateOrder={settings.coordinateOrder}
        ecefPrecision={precision.ecef}
        padDecimals={settings.padDecimals}
        decimalPrecision={precision.decimal}
        layout='split'
      />
    </PageWrapper>
  )
}
