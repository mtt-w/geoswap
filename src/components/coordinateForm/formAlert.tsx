import React from 'react'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Box, Text } from '@chakra-ui/react'

const InlineAlert = React.memo(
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

export const BaseAlert = React.memo(
  ({ validation }: { validation: ValidationResult }) => {
    return (
      <Box
        borderBottomRadius={'md'}
        display={'flex'}
        flexDirection={'column'}
        textStyle={'xs'}
        paddingInline={3}
        paddingBlock={2.5}
        color={validation.isValid ? 'fg' : 'orange.900'}
        background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
        width={'100%'}
        border='1px solid'
        borderColor={validation.isValid ? 'border.emphasized' : 'orange.200'}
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
export const FormAlert = React.memo(
  ({
    validation,
    inline
  }: {
    validation: ValidationResult
    inline?: boolean
  }) => {
    return inline ? (
      <InlineAlert validation={validation} />
    ) : (
      <BaseAlert validation={validation} />
    )
  }
)
