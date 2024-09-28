import {
  Alert,
  Button,
  ColorModeButton,
  Field,
  Provider
} from '@/components/ui'
import { Box, Input, Kbd, Text } from '@chakra-ui/react'
import * as geolib from 'geolib'
import { useCallback, useRef, useState } from 'react'

function IndexPopup() {
  const [coordinate, setCoordinate] = useState('')
  const [validation, setValidation] = useState<{
    message?: string
    valid: boolean
  }>({
    message: '',
    valid: true
  })

  const validateCoordinates = useCallback((input: string) => {
    if (input?.trim() === '') {
      return {
        message: `The input is empty.`,
        valid: false
      }
    }

    const coordinateRegex =
      /^[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)$/

    const parts = input.split(/\s*[,| ]\s*/)

    if (parts.length < 2) {
      return {
        message: `The coordinates are missing a valid separator: <code>comma (,) pipe (|) spaces ( )</code>`,
        valid: false
      }
    }

    const [firstCoordinate, secondCoordinate] = parts

    // Validate both coordinates
    if (!coordinateRegex.test(firstCoordinate)) {
      return {
        message: `The first coordinate "${firstCoordinate}" is not a valid coordinate type.`,
        valid: false
      }
    }

    if (!coordinateRegex.test(secondCoordinate)) {
      return {
        message: `The second coordinate "${secondCoordinate}" is not a valid coordinate type.`,
        valid: false
      }
    }

    if (parts.length > 2) {
      return {
        message: `The elevation coordinates will be ignored`,
        valid: true
      }
    }

    return {
      message: `The input "${input}" is valid.`,
      valid: true
    }
  }, [])

  const validateCoordinatesWithValues = useCallback((input: string) => {
    if (input?.trim() === '') {
      return {
        message: null,
        valid: false
      }
    }

    const parts = input
      .trim()
      .split(/\s*[,| ]\s*/)
      .filter((part) => part !== '')

    if (parts.length < 2) {
      if (isNaN(Number(parts[0]))) {
        return {
          message: `"${parts[0]}" is not a valid coordinate.`,
          valid: false
        }
      }
      return {
        message: `Only one coordinate was provided when two were expected.`,
        valid: false
      }
    }

    const firstCoordinate = Number(parts[0])
    const secondCoordinate = Number(parts[1])

    console.log(firstCoordinate, secondCoordinate, parts)
    if (
      isNaN(firstCoordinate) ||
      firstCoordinate > 180 ||
      firstCoordinate < -180
    ) {
      return {
        message: `"${parts[0]}" is not a valid coordinate.`,
        valid: false
      }
    }
    if (isNaN(secondCoordinate)) {
      return {
        message: `"${parts[1]}" is not a valid coordinate or separator (comma, pipe, space).`,
        valid: false
      }
    }
    if (secondCoordinate > 180 || secondCoordinate < -180) {
      return {
        message: `"${parts[1]}" is not a valid coordinate.`,
        valid: false
      }
    }

    if (parts.length > 2) {
      return {
        message: `Altitude coordinate will be ignored and removed.`,
        valid: true
      }
    }

    return {
      message: `The input "${input}" is valid.`,
      valid: true
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setCoordinate(value)
    setValidation(validateCoordinatesWithValues(value))
  }

  const HelperText = () => {
    return (
      <>
        <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>space</Kbd> separated
      </>
    )
  }

  return (
    <Provider>
      <Box minWidth={500} padding={5} background={'bg.subtle'}>
        <ColorModeButton />
        <Field label='Coordinates' helperText={<HelperText />} gap={1}>
          <Input onChange={handleChange} value={coordinate} />
        </Field>
        <Box
          display={'flex'}
          flexDirection={'column'}
          textStyle={'xs'}
          paddingInline={3}
          paddingBlock={2}
          background={'bg.emphasized'}
        >
          {validation.valid == false && (
            <Text textStyle={'sm'}>{validation.message}</Text>
          )}
          Latitude ranges between -90° and 90°. Longitude between -180° and 180°
        </Box>
        {/* <Button className='w-full' disabled={!validation.valid}>Submit</Button> */}
      </Box>
    </Provider>
  )
}

export default IndexPopup
