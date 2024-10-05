import { Button, Field } from '@/components/ui'
import {
  validateCoordinates,
  type ValidationResult
} from '@/utils/validateCoordinates'
import { Box, Input, Kbd, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { Controller, useForm, type SubmitHandler } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'

const CoordinateForm = () => {
  const navigation = useNavigate()
  const [coordinateInput, setCoordinateInput] = useState('')
  const [validation, setValidation] = useState<ValidationResult>({
    isValid: true,
    message: '',
    coordinates: []
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setCoordinateInput(value)
    setValidation(validateCoordinates(value))
  }

  const HelperText = () => {
    return (
      <>
        <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>space</Kbd> separated
      </>
    )
  }

  return (
    <>
      <Box position={'relative'}>
        <Field label='Coordinates' helperText={<HelperText />} gap={1}>
          <Input
            className='light'
            onChange={handleChange}
            value={coordinateInput}
            borderBottomRadius={0}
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
          onClick={() =>
            navigation('/results', {
              state: { coordinates: validation.coordinates }
            })
          }
        >
          Submit
        </Button>
      </Box>
      <Box
        borderBottomRadius={'md'}
        display={'flex'}
        flexDirection={'column'}
        textStyle={'xs'}
        paddingInline={3}
        paddingBlock={2}
        color={validation.isValid ? 'fg' : 'orange.900'}
        background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
      >
        {!validation.isValid && (
          <Text fontWeight={'600'} textStyle={'sm'}>
            {validation.message}
          </Text>
        )}
        Latitude ranges between -90° and 90°. Longitude between -180° and 180°{' '}
        {validation.elevation && (
          <Text fontStyle={'italic'}>
            Elevation <strong>{validation.elevation}</strong> will be ignored
          </Text>
        )}
      </Box>
    </>
  )
}

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
