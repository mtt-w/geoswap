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

interface FormValues {
  coordinateInput: string
}

const CoordinateForm = React.memo(({ inline }: { inline?: boolean }) => {
  const navigation = useNavigate()
  const [submitted, setSubmitted, { isLoading: submittedLoading }] =
    useStorage<ValidationResult>('submitted')

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { isDirty }
  } = useForm<FormValues>({
    values: {
      coordinateInput:
        !submittedLoading && submitted ? submitted.submittedRaw : ''
    }
  })
  const watchInput = watch('coordinateInput')
  const validation = validateCoordinates(watchInput)

  const isValid = !isDirty || validation.isValid

  const onSubmit = (data: { coordinateInput: string }) => {
    setSubmitted(validation)
    navigation('/results')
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
        as='form'
        minWidth={'350px'}
        position={'relative'}
        zIndex={1}
        onSubmit={handleSubmit(onSubmit)}
      >
        <Field
          label={!inline && 'Coordinates'}
          helperText={!inline && <HelperText />}
          gap={1}
        >
          <Input
            {...register('coordinateInput')}
            placeholder={inline && 'Coordinates'}
            borderRadius={'lg'}
            borderBottomRadius={!inline && 0}
            color={'fg'}
            borderBottom={!inline && 'none'}
            paddingRight={20}
            size={inline ? 'sm' : 'md'}
            className='light'
          />
        </Field>
        <FormActions
          inline={inline}
          isDirty={isDirty}
          isValid={isValid}
          reset={reset}
          coordinateInputValue={watchInput}
        />
      </Box>
      <FormAlert validation={{ ...validation, isValid }} inline={inline} />
    </Box>
  )
})

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
