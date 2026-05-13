import { useEffect, useState } from 'react'
import { Field } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { detectFormat } from '@/utils/parseUniversal/parsers/detectFormat'
import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import { normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import { Box, Input } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from 'react-router'

import { FormActions } from './formActions'
import { HelperText } from './helperText'
import { parseSubmittedCoordinates } from './parseSubmittedCoordinates'

const CoordinateForm = ({ inline }: { inline?: boolean }) => {
  const navigation = useNavigate()
  const { value: submitted, setValue: setSubmitted } =
    useStorage(storeSubmittedValue)

  const { value: storedSelectedFormat, setValue: setStoredSelectedFormat } =
    useStorage(storeSelectedFormat)
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)

  const [selectedFormat, setSelectedFormat] =
    useState<CoordinateFormat>('Unknown')

  useEffect(() => {
    setSelectedFormat((storedSelectedFormat as CoordinateFormat) || 'Unknown')
  }, [storedSelectedFormat])

  const updateSelectedFormatFromInput = (input: string) => {
    if (!input.trim()) {
      setSelectedFormat('Unknown')
      return
    }

    const format = detectFormat(input)
    setSelectedFormat(format === 'Unknown' ? 'DD' : format)
  }

  const form = useForm({
    defaultValues: {
      coordinateInput: submitted || ''
    },
    onSubmit: async ({ value }) => {
      const input = value.coordinateInput.trim()

      // Clear any old results, errors, and fallback info first
      await storeSubmitted.setValue(undefined as any)
      await storeFormatFallback.setValue(undefined)

      // Store the new input
      setSubmitted(input)

      const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
        input,
        selectedFormat,
        settings
      )

      await setStoredSelectedFormat(selectedFormat)

      if (fallbackInfo) {
        await storeFormatFallback.setValue(fallbackInfo)
      }

      // Check if parsing resulted in an error
      if ('error' in parseResult) {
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
            <Field label={!inline && 'Coordinates'} gap={1}>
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
                  updateSelectedFormatFromInput(newValue)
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
      <Box
        hidden={inline}
        minWidth={inline ? '400px' : '500px'}
        position={'relative'}
        zIndex={1}
        fontSize={'xs'}
      >
        <HelperText format={selectedFormat || 'Unknown'} />
      </Box>
    </>
  )
}

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
