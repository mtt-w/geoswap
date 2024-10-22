import { Alert as ChakraAlert, Stack } from '@chakra-ui/react'
import { forwardRef } from 'react'

export interface AlertProps extends Omit<ChakraAlert.RootProps, 'title'> {
  title?: React.ReactNode
  icon?: React.ReactElement
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  function Alert(props, ref) {
    const { title, children, icon, ...rest } = props
    return (
      <ChakraAlert.Root ref={ref} {...rest}>
        {icon && <ChakraAlert.Indicator>{icon}</ChakraAlert.Indicator>}
        {children ? (
          <Stack gap='0'>
            <ChakraAlert.Title textStyle={'md'}>{title}</ChakraAlert.Title>
            <ChakraAlert.Description textStyle={'sm'}>
              {children}
            </ChakraAlert.Description>
          </Stack>
        ) : (
          <ChakraAlert.Title>{title}</ChakraAlert.Title>
        )}
      </ChakraAlert.Root>
    )
  }
)
