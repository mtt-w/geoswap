import type { ReactNode, Ref } from 'react'
import { Tooltip as ChakraTooltip, Portal } from '@chakra-ui/react'

export interface TooltipProps extends ChakraTooltip.RootProps {
  children: ReactNode
  content: ReactNode
  contentProps?: ChakraTooltip.ContentProps
  disabled?: boolean
  portalled?: boolean
  ref?: Ref<HTMLDivElement>
}

// Chakra's tooltip snippet: a hint on hover and focus, never the browser's
// own title tooltip. The trigger is the child itself; a disabled control,
// which gets no pointer events, needs a wrapper as the child instead.
export const Tooltip = ({
  children,
  content,
  contentProps,
  disabled,
  portalled = true,
  ref,
  ...rest
}: TooltipProps) => {
  if (disabled) return children

  return (
    <ChakraTooltip.Root {...rest}>
      <ChakraTooltip.Trigger asChild>{children}</ChakraTooltip.Trigger>
      <Portal disabled={!portalled}>
        <ChakraTooltip.Positioner>
          <ChakraTooltip.Content ref={ref} {...contentProps}>
            {content}
          </ChakraTooltip.Content>
        </ChakraTooltip.Positioner>
      </Portal>
    </ChakraTooltip.Root>
  )
}
