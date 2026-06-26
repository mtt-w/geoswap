'use client'

import {
  Toaster as ChakraToaster,
  createToaster,
  Portal,
  Spinner,
  Stack,
  Toast
} from '@chakra-ui/react'

export const toaster = createToaster({
  placement: 'bottom',
  pauseOnPageIdle: true,
  overlap: true,
  max: 8,
  duration: 1500
})

export const Toaster = () => {
  return (
    <Portal>
      <ChakraToaster toaster={toaster}>
        {(toast) => (
          <Toast.Root
            bg='bg.panel/80'
            css={{
              '&[data-type=info]': {
                bg: 'gray.muted/80',
                color: 'gray.fg'
              },
              '&[data-type=success]': {
                bg: 'green.solid/80',
                color: 'green.contrast'
              },
              '&[data-type=warning]': {
                bg: 'orange.solid/80',
                color: 'orange.contrast'
              },
              '&[data-type=error]': {
                bg: 'red.solid/80',
                color: 'red.contrast'
              }
            }}
            backdropFilter={'blur(2px)'}
            padding={'2'}
            width='xs'
          >
            {toast.type === 'loading' ? (
              <Spinner color='blue.solid' size='sm' />
            ) : (
              <Toast.Indicator />
            )}
            <Stack flex='1' gap='0' maxWidth='100%'>
              {toast.title && <Toast.Title>{toast.title}</Toast.Title>}
              {toast.description && (
                <Toast.Description>{toast.description}</Toast.Description>
              )}
            </Stack>
            {toast.action && (
              <Toast.ActionTrigger>{toast.action.label}</Toast.ActionTrigger>
            )}

            {toast.closable && <Toast.CloseTrigger />}
          </Toast.Root>
        )}
      </ChakraToaster>
    </Portal>
  )
}
