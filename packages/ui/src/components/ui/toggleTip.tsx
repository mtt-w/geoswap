import type { ReactNode, RefObject } from 'react'
import {
  IconButton,
  Popover,
  Portal,
  type IconButtonProps
} from '@chakra-ui/react'
import { LuInfo } from 'react-icons/lu'

interface ToggleTipProps extends Popover.RootProps {
  children: ReactNode
  content: ReactNode
  contentProps?: Popover.ContentProps
  portalled?: boolean
  portalRef?: RefObject<HTMLElement | null>
  showArrow?: boolean
}

const ToggleTip = ({
  children,
  content,
  contentProps,
  portalled = true,
  portalRef,
  showArrow,
  ...rest
}: ToggleTipProps) => (
  <Popover.Root {...rest} positioning={{ ...rest.positioning, gutter: 4 }}>
    <Popover.Trigger asChild>{children}</Popover.Trigger>
    <Portal container={portalRef} disabled={!portalled}>
      <Popover.Positioner>
        <Popover.Content
          width='auto'
          paddingX={2}
          paddingY={1}
          textStyle='xs'
          rounded='sm'
          {...contentProps}
        >
          {showArrow && (
            <Popover.Arrow>
              <Popover.ArrowTip />
            </Popover.Arrow>
          )}
          {content}
        </Popover.Content>
      </Popover.Positioner>
    </Portal>
  </Popover.Root>
)

interface InfoTipProps extends Omit<ToggleTipProps, 'children' | 'content'> {
  buttonProps?: IconButtonProps
  children: ReactNode
}

const InfoTip = ({ children, buttonProps, ...rest }: InfoTipProps) => (
  <ToggleTip content={children} {...rest}>
    <IconButton
      aria-label='Information'
      colorPalette='gray'
      size='2xs'
      variant='ghost'
      {...buttonProps}
    >
      <LuInfo />
    </IconButton>
  </ToggleTip>
)

export { InfoTip, ToggleTip }
export type { InfoTipProps, ToggleTipProps }
