import type { ReactElement, ReactNode } from 'react'
import {
  Alert,
  CloseButton,
  Dialog,
  Portal,
  type AlertRootProps
} from '@chakra-ui/react'
import { LuCircleAlert, LuMailCheck } from 'react-icons/lu'

interface AccountDialogProps {
  // The dialog's Body and Footer. They mount on open and unmount on close, so
  // each opening starts with a fresh form.
  children: ReactNode
  // Where focus starts, when not the first field or link.
  initialFocusEl?: () => HTMLElement | null
  onOpenChange: (open: boolean) => void
  open: boolean
  title: string
  // The button that opens the dialog.
  trigger?: ReactElement
}

// One change to the account, in a dialog over the account page.
export const AccountDialog = ({
  children,
  initialFocusEl,
  onOpenChange,
  open,
  title,
  trigger
}: AccountDialogProps) => (
  <Dialog.Root
    initialFocusEl={initialFocusEl}
    lazyMount
    onOpenChange={(details) => onOpenChange(details.open)}
    open={open}
    placement='center'
    size='sm'
    unmountOnExit
  >
    {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
    <Portal>
      <Dialog.Backdrop />
      <Dialog.Positioner>
        {/* Clear of the screen's edges on a phone. */}
        <Dialog.Content marginX={4}>
          <Dialog.Header>
            <Dialog.Title fontSize='lg' letterSpacing='-0.02em'>
              {title}
            </Dialog.Title>
          </Dialog.Header>
          {children}
          <Dialog.CloseTrigger asChild>
            <CloseButton size='sm' />
          </Dialog.CloseTrigger>
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>
)

interface NoticeProps extends Omit<AlertRootProps, 'title'> {
  children: ReactNode
  title: string
}

// Why a change failed, as on the auth pages. role='alert' has screen readers
// announce it, which Alert.Root's plain div doesn't.
export const ErrorNotice = ({ children, title, ...rest }: NoticeProps) => (
  <Alert.Root role='alert' status='error' variant='subtle' {...rest}>
    <Alert.Indicator>
      <LuCircleAlert />
    </Alert.Indicator>
    <Alert.Content>
      <Alert.Title>{title}</Alert.Title>
      <Alert.Description overflowWrap='anywhere'>{children}</Alert.Description>
    </Alert.Content>
  </Alert.Root>
)

// An email is on its way. It replaces the form that was focused, so it takes
// focus itself, and role='status' has screen readers read it.
export const SentNotice = ({ children, title, ...rest }: NoticeProps) => (
  <Alert.Root
    ref={(notice) => notice?.focus()}
    focusRing='none'
    role='status'
    status='info'
    tabIndex={-1}
    variant='subtle'
    {...rest}
  >
    <Alert.Indicator>
      <LuMailCheck />
    </Alert.Indicator>
    <Alert.Content>
      <Alert.Title>{title}</Alert.Title>
      <Alert.Description overflowWrap='anywhere'>{children}</Alert.Description>
    </Alert.Content>
  </Alert.Root>
)
