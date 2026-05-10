import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo } from 'react'
import { PageWrapper } from '@/components/layout'
import { ResultColumn } from '@/components/results'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { parseUniversal } from '@/utils/parseUniversal'
import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import { getEffectivePrecision, normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSelectedFormat,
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
  const { value: selectedFormat } = useStorage(storeSelectedFormat)
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)
  const precision = getEffectivePrecision(settings)

  const displayResult = useMemo(() => {
    if (!submitted || 'error' in submitted || !inputValue) {
      return submitted
    }

    const options = {
      decimal: precision.decimal,
      ddm: precision.ddm,
      dms: precision.dms,
      geohash: precision.geohash,
      maidenhead: precision.maidenhead,
      mgrs: precision.mgrs,
      padDecimals: settings.padDecimals,
      preserveAltitude: settings.preserveAltitude,
      utm: precision.utm,
      overrideFormat:
        selectedFormat && selectedFormat !== 'Unknown'
          ? (selectedFormat as CoordinateFormat)
          : undefined
    }

    const parseResult = parseUniversal(inputValue, options)
    if (!('error' in parseResult)) {
      return parseResult
    }

    const autoDetectResult = parseUniversal(inputValue, {
      decimal: precision.decimal,
      ddm: precision.ddm,
      dms: precision.dms,
      geohash: precision.geohash,
      maidenhead: precision.maidenhead,
      mgrs: precision.mgrs,
      padDecimals: settings.padDecimals,
      preserveAltitude: settings.preserveAltitude,
      utm: precision.utm
    })

    return 'error' in autoDetectResult ? submitted : autoDetectResult
  }, [
    inputValue,
    precision.ddm,
    precision.decimal,
    precision.dms,
    precision.geohash,
    precision.maidenhead,
    precision.mgrs,
    precision.utm,
    selectedFormat,
    settings.padDecimals,
    settings.preserveAltitude,
    submitted
  ])

  if (submittedLoading || displayResult === null) {
    return <Text>Loading...</Text>
  }

  if (!displayResult) {
    return (
      <Alert title='No coordinates submitted' status='info'>
        Please enter coordinates to see results.
      </Alert>
    )
  }

  // Handle complete error case (no fallback)
  if ('error' in displayResult) {
    return (
      <Alert title='' status='info' variant='surface' colorPalette='orange'>
        {displayResult.error.message}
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
  if ('interpretations' in displayResult) {
    const [latLngInterp, lngLatInterp] = displayResult.interpretations

    return (
      <PageWrapper>
        {FallbackAlert}
        <SimpleGrid columns={2} gap={4}>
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
    <PageWrapper>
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
