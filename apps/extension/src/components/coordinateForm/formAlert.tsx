import { Box, Text } from '@chakra-ui/react'

interface ValidationResult {
  isValid: boolean
  message?: string
  elevation?: string
}

const InlineAlert = ({ validation }: { validation: ValidationResult }) => {
  return (
    !validation.isValid && (
      <Box
        textStyle={'xs'}
        position={'absolute'}
        top={'100%'}
        flexDirection={'column'}
        display={'flex'}
        width={'100%'}
        color={validation.isValid ? 'fg' : 'orange.900'}
        background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
        borderBottomRadius={'md'}
        boxShadow={'0 4px 4px rgba(0, 0, 0, 0.05)'}
        paddingBlock={2}
        paddingInline={3}
      >
        <>
          <Text textStyle={'sm'} fontWeight={'600'}>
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

export const BaseAlert = ({ validation }: { validation: ValidationResult }) => {
  return (
    <Box
      textStyle={'xs'}
      flexDirection={'column'}
      display={'flex'}
      width={'100%'}
      color={validation.isValid ? 'fg' : 'orange.900'}
      background={validation.isValid ? 'bg.emphasized/50' : 'orange.100'}
      border='1px solid'
      borderColor={validation.isValid ? 'border.emphasized' : 'orange.200'}
      borderBottomRadius={'md'}
      paddingBlock={2.5}
      paddingInline={3}
    >
      {!validation.isValid && (
        <Text textStyle={'sm'} fontWeight={'600'}>
          {validation.message}
        </Text>
      )}
      <Box>
        Latitude ranges between -90° and 90°. Longitude between -180° and 180°.
        {validation.elevation && (
          <Text fontStyle={'italic'}>
            Elevation <strong>{validation.elevation}</strong> will be ignored
          </Text>
        )}
      </Box>
    </Box>
  )
}

export const FormAlert = ({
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
