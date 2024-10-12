import { Button, Field } from '@/components/ui'
import { storageLocal } from '@/utils/storage'
import {
  validateCoordinates,
  type ValidationResult
} from '@/utils/validateCoordinates'
import { Box, Group, Input, Kbd, Text } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { LuUndo2 } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'

import { useStorage } from '@plasmohq/storage/hook'

type CoordinateFormTypes = {
  inline?: boolean
}

const HelperText = React.memo(() => {
  return (
    <>
      <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>space</Kbd> separated
    </>
  )
})

const FormAlert = React.memo(
  ({ validation }: { validation: ValidationResult }) => {
    return (
      <Box
        borderBottomRadius={'md'}
        display={'flex'}
        flexDirection={'column'}
        textStyle={'xs'}
        paddingInline={3}
        paddingBlock={2}
        color={validation.isValid ? 'fg' : 'orange.900'}
        background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
        width={'100%'}
        border='1px solid'
        borderColor='bg.emphasized'
      >
        {!validation.isValid && (
          <Text fontWeight={'600'} textStyle={'sm'}>
            {validation.message}
          </Text>
        )}
        <Box>
          Latitude ranges between -90° and 90°. Longitude between -180° and
          180°.
          {validation.elevation && (
            <Text fontStyle={'italic'}>
              Elevation <strong>{validation.elevation}</strong> will be ignored
            </Text>
          )}
        </Box>
      </Box>
    )
  }
)

const FormAlertInline = React.memo(
  ({ validation }: { validation: ValidationResult }) => {
    return (
      !validation.isValid && (
        <Box
          borderBottomRadius={'md'}
          display={'flex'}
          flexDirection={'column'}
          textStyle={'xs'}
          paddingInline={3}
          paddingBlock={2}
          color={validation.isValid ? 'fg' : 'orange.900'}
          background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
          position={'absolute'}
          top={'100%'}
          width={'100%'}
          boxShadow={'0 4px 4px rgba(0, 0, 0, 0.05)'}
        >
          <>
            <Text fontWeight={'600'} textStyle={'sm'}>
              {validation.message}
            </Text>
            <Text>
              Latitude ranges between -90° and 90°. Longitude between -180° and
              180°.
            </Text>
          </>
        </Box>
      )
    )
  }
)

const CoordinateForm: React.FC<CoordinateFormTypes> = React.memo(
  ({ inline }) => {
    const navigation = useNavigate()
    const { state } = useLocation()
    const [inputRaw, setInputRaw] = useStorage('inputRaw')
    const [inputTrim, setInputTrim] = useStorage('inputTrim')
    const [coordinates, setCoordinates] = useStorage('coordinates')
    const {
      control,
      handleSubmit,
      watch,
      reset,
      formState: { isDirty }
    } = useForm({
      defaultValues: {
        coordinateInput: state?.submittedRawValue || ''
      }
    })

    const coordinateInput = watch('coordinateInput')
    const validation = validateCoordinates(coordinateInput)

    const isValid = !isDirty || validation.isValid

    const onSubmit = (data: { coordinateInput: string }) => {
      setInputRaw(data.coordinateInput)
      setInputTrim(validation.submittedTrim)
      setCoordinates(validation.coordinates)
      navigation('/results', {
        state: {
          submittedRawValue: data.coordinateInput,
          submittedTrimValue: validation.submittedTrim,
          coordinates: validation.coordinates
        }
      })
    }

    const FormActions = useMemo(() => {
      return (
        <Group
          position={'absolute'}
          right={inline ? 2 : 3}
          bottom={inline ? 1 : 2}
          gap={1}
        >
          {isDirty && inline && (
            <Button
              colorPalette={'blue'}
              aria-label='Reset'
              variant='ghost'
              size={'xs'}
              onClick={() => reset()}
            >
              <LuUndo2 />
            </Button>
          )}
          <Button
            colorPalette={'blue'}
            size={'xs'}
            disabled={!isValid}
            hidden={coordinateInput.length === 0}
            type='submit'
          >
            Submit
          </Button>
        </Group>
      )
    }, [coordinateInput, isValid])

    return (
      <Box
        position={'relative'}
        background={!isValid && inline && 'orange.100'}
        borderTopRadius={'md'}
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
          {FormActions}
        </Box>
        {inline ? (
          <FormAlertInline validation={{ ...validation, isValid }} />
        ) : (
          <FormAlert validation={{ ...validation, isValid }} />
        )}
      </Box>
    )
  }
)

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
