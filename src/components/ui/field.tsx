import { Field as ChakraField } from '@chakra-ui/react'
import { forwardRef } from 'react'

export interface FieldProps extends Omit<ChakraField.RootProps, 'label'> {
  label?: React.ReactNode
  helperText?: React.ReactNode
  errorText?: React.ReactNode
  asterisk?: boolean
}

export const Field = forwardRef<HTMLDivElement, FieldProps>(
  function Field(props, ref) {
    const { label, children, helperText, errorText, asterisk, ...rest } = props
    return (
      <ChakraField.Root ref={ref} {...rest}>
        {label && (
          <ChakraField.Label>
            {label} {asterisk && <ChakraField.RequiredIndicator />}
          </ChakraField.Label>
        )}
        {helperText && (
          <ChakraField.HelperText position='absolute' right={0} color='fg'>
            {helperText}
          </ChakraField.HelperText>
        )}
        {children}
        {errorText && (
          <ChakraField.ErrorText>{errorText}</ChakraField.ErrorText>
        )}
      </ChakraField.Root>
    )
  }
)
