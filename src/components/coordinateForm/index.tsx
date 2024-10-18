import { Button, Field } from '@/components/ui'
import { storageLocal } from '@/utils/storage'
import {
  validateCoordinates,
  type ValidationResult
} from '@/utils/validateCoordinates'
import { Box, Group, Input, Kbd, Text } from '@chakra-ui/react'
import React from 'react'
import { Controller, useForm, type FieldValues } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'

import { useStorage } from '@plasmohq/storage/hook'

import { FormActions } from './formActions'
import { FormAlert } from './formAlert'
import { HelperText } from './helperText'

const CoordinateForm = React.memo(({ inline }: { inline?: boolean }) => {
  const navigation = useNavigate()
  const { state } = useLocation()
  const [inputRaw, setInputRaw, { setRenderValue }] = useStorage('inputRaw')
  const [inputTrim, setInputTrim] = useStorage('inputTrim')
  const [coordinates, setCoordinates] = useStorage('coordinates')
  const [submitted, setSubmitted] = useStorage('submitted')
  // prettier-ignore
  const { control, handleSubmit, watch, reset, formState: { isDirty }
  } = useForm({
    values: {
      coordinateInput: inputRaw || ''
    }
  })

  const coordinateInput = watch('coordinateInput')
  const validation = validateCoordinates(coordinateInput)

  const isValid = !isDirty || validation.isValid

  const onSubmit = (data: { coordinateInput: string }) => {
    setInputRaw(data.coordinateInput)
    setInputTrim(validation.submittedTrim)
    setCoordinates(validation.coordinates)
    setSubmitted({
      submittedRawValue: data.coordinateInput,
      submittedTrimValue: validation.submittedTrim,
      coordinates: validation.coordinates
    })
    navigation('/results', {
      state: {
        submittedRawValue: data.coordinateInput,
        submittedTrimValue: validation.submittedTrim,
        coordinates: validation.coordinates
      }
    })
  }

  return (
    <Box
      position={'relative'}
      background={!isValid && inline && 'orange.100'}
      borderTopRadius={'xl'}
      width={'100%'}
      maxWidth={500}
      top={!inline && -4}
      margin={inline ? 'unset' : 'auto'}
    >
      <Box
        position={'relative'}
        as='form'
        onSubmit={handleSubmit(onSubmit)}
        minWidth={'350px'}
        zIndex={1}
      >
        <Field
          label={!inline && 'Coordinates'}
          helperText={!inline && <HelperText />}
          gap={1}
        >
          <Controller
            name='coordinateInput'
            control={control}
            rules={{
              validate: (value) =>
                validateCoordinates(value).isValid || 'Invalid coordinates'
            }}
            render={({ field }) => (
              <Input
                {...field}
                placeholder={inline && 'Coordinates'}
                borderRadius={'lg'}
                borderBottomRadius={!inline && 0}
                color={'fg'}
                borderBottom={!inline && 'none'}
                paddingRight={20}
                size={inline ? 'sm' : 'md'}
                className='light'
              />
            )}
          />
        </Field>
        <FormActions
          inline={inline}
          isDirty={isDirty}
          isValid={isValid}
          reset={reset}
          coordinateInput={coordinateInput}
        />
      </Box>
      <FormAlert validation={{ ...validation, isValid }} inline={inline} />
    </Box>
  )
})

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
