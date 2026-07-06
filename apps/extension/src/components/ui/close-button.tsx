import { forwardRef } from 'react'
import type { ButtonProps as ChakraCloseButtonProps } from '@chakra-ui/react'
import { IconButton as ChakraIconButton } from '@chakra-ui/react'
import { LuX } from 'react-icons/lu'

export interface CloseButtonProps extends ChakraCloseButtonProps {}

export const CloseButton = forwardRef<HTMLButtonElement, CloseButtonProps>(
  function CloseButton(props, ref) {
    return (
      <ChakraIconButton ref={ref} aria-label='Close' variant='ghost' {...props}>
        {props.children ?? <LuX />}
      </ChakraIconButton>
    )
  }
)
