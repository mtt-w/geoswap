import { useState } from 'react'
import { Alert, Field } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { parseUniversal } from '@/utils/parseUniversal'
import { detectFormat } from '@/utils/parseUniversal/parsers/detectFormat'
import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import { getEffectivePrecision, normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import { Box, Input } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { LuSparkles } from 'react-icons/lu'
import { useNavigate } from 'react-router'

import { FormActions } from './formActions'
import { HelperText } from './helperText'

interface FormValues {
  coordinateInput: string
}

const CoordinateForm = ({ inline }: { inline?: boolean }) => {
  const navigation = useNavigate()
  const {
    value: submitted,
    setValue: setSubmitted,
    fallback,
    isLoading
  } = useStorage(storeSubmittedValue)

  const { value: selectedFormat, setValue: setSelectedFormat } =
    useStorage(storeSelectedFormat)
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)
  const precision = getEffectivePrecision(settings)

  const [detectedFormat, setDetectedFormat] =
    useState<CoordinateFormat>('Unknown')
  const [parseError, setParseError] = useState<{ message: string } | null>(null)

  const form = useForm({
    defaultValues: {
      coordinateInput: submitted || ''
    },
    onSubmit: async ({ value }) => {
      const input = value.coordinateInput.trim()

      // Clear any old results, errors, and fallback info first
      await storeSubmitted.setValue(undefined as any)
      await storeFormatFallback.setValue(undefined)
      setParseError(null)

      // Store the new input
      setSubmitted(input)

      // Parse coordinates with parseUniversal, using selected format if not Unknown
      let parseResult = parseUniversal(input, {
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
          selectedFormat !== 'Unknown' && selectedFormat
            ? (selectedFormat as CoordinateFormat)
            : undefined
      })

      let didFallback = false
      // If override format failed, fallback to auto-detection
      if (
        'error' in parseResult &&
        selectedFormat &&
        selectedFormat !== 'Unknown'
      ) {
        console.log(
          `Selected format "${selectedFormat}" failed, falling back to auto-detection`
        )
        const autoDetectResult = parseUniversal(input, {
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

        // If auto-detection succeeded, track the fallback and navigate
        if (!('error' in autoDetectResult)) {
          didFallback = true
          parseResult = autoDetectResult

          // Store fallback info
          await storeFormatFallback.setValue({
            selectedFormat,
            detectedFormat: autoDetectResult.detectedFormat
          })
        }
      }

      // Check if parsing resulted in an error
      if ('error' in parseResult) {
        setParseError({ message: parseResult.error.message })
        // Store the error result so Results page can show it
        await storeSubmitted.setValue(parseResult)
        return // Don't navigate if there's an error and no fallback
      }

      await storeSubmitted.setValue(parseResult)

      console.log('Parsed result:', parseResult)

      // Navigate to results (including when we successfully fell back)
      navigation('/results')
    }
  })

  return (
    <>
      <Box
        as='form'
        minWidth={inline ? '400px' : '500px'}
        position={'relative'}
        zIndex={1}
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <form.Field name='coordinateInput'>
          {(field) => (
            <Field
              label={!inline && 'Coordinates'}
              helperText={
                !inline && <HelperText format={selectedFormat || 'Unknown'} />
              }
              gap={1}
            >
              <Input
                placeholder={inline ? 'Coordinates' : undefined}
                borderRadius={'lg'}
                color={'fg'}
                background={'bg'}
                size={inline ? 'sm' : 'md'}
                className='light'
                focusRingColor={'blue.500/50'}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => {
                  const newValue = e.target.value
                  field.handleChange(newValue)

                  // Clear any previous errors
                  setParseError(null)

                  // Auto-detect format as user types
                  if (newValue.trim()) {
                    const format = detectFormat(newValue)
                    setDetectedFormat(format)
                    setSelectedFormat(format)
                  } else {
                    setDetectedFormat('Unknown')
                    setSelectedFormat('Unknown')
                  }
                }}
              />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state}>
          {(state) => {
            return (
              <>
                <FormActions
                  inline={inline}
                  isValid={state.isValid}
                  coordinateValue={state.values.coordinateInput}
                  detectedFormat={detectedFormat}
                  selectedFormat={
                    (selectedFormat as CoordinateFormat) || 'Unknown'
                  }
                  onFormatChange={(format) => setSelectedFormat(format)}
                />
              </>
            )
          }}
        </form.Subscribe>
      </Box>
    </>
  )
}

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
