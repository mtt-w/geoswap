import { Button, Field } from '@/components/ui'
import {
  validateCoordinates,
  type ValidationResult
} from '@/utils/validateCoordinates'
import { Box, Input, Kbd, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { Controller, useForm, type SubmitHandler } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'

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
        boxShadow={'0 4px 4px rgba(0, 0, 0, 0.05)'}
      >
        {!validation.isValid && (
          <Text fontWeight={'600'} textStyle={'sm'}>
            {validation.message}
          </Text>
        )}
        <Box>
          Latitude ranges between -90° and 90°. Longitude between -180° and 180°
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
        {!validation.isValid && (
          <>
            <Text fontWeight={'600'} textStyle={'sm'}>
              {validation.message}
            </Text>
            <Text>
              Latitude ranges between -90° and 90°. Longitude between -180° and
              180°
            </Text>
          </>
        )}
      </Box>
    )
  }
)

const CoordinateForm: React.FC<CoordinateFormTypes> = React.memo(
  ({ inline }) => {
    const navigation = useNavigate()
    const { state } = useLocation()

    const [coordinateInput, setCoordinateInput] = useState(
      state?.submittedValue || ''
    )
    const [validation, setValidation] = useState<ValidationResult>({
      isValid: true,
      message: '',
      coordinates: []
    })

    const handleChange = React.useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setCoordinateInput(value)
        setValidation(validateCoordinates(value))
      },
      [setCoordinateInput, setValidation]
    )

    const handleSubmit = React.useCallback(
      (event: React.FormEvent) => {
        event.preventDefault()

        navigation('/results', {
          state: {
            submittedValue: coordinateInput,
            coordinates: validation.coordinates
          }
        })
      },
      [navigation, coordinateInput, validation.coordinates]
    )

    return (
      <Box
        position={'relative'}
        background={!validation.isValid && inline && 'orange.100'}
        borderTopRadius={'md'}
      >
        <Box
          position={'relative'}
          as='form'
          onSubmit={handleSubmit}
          minWidth={'350px'}
          zIndex={1}
        >
          <Field
            label={!inline && 'Coordinates'}
            helperText={!inline && <HelperText />}
            gap={1}
          >
            <Input
              className='light'
              onChange={handleChange}
              value={coordinateInput}
              borderBottomRadius={!inline && 0}
              color={'fg'}
              border={'none'}
              paddingRight={20}
            />
          </Field>
          <Button
            colorPalette={'blue'}
            size={'xs'}
            disabled={!validation.isValid}
            hidden={coordinateInput.length === 0}
            position={'absolute'}
            right={3}
            bottom={2}
            type='submit'
          >
            Submit
          </Button>
        </Box>
        {inline ? (
          <FormAlertInline validation={validation} />
        ) : (
          <FormAlert validation={validation} />
        )}
      </Box>
    )
  }
)

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
