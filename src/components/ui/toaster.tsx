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
  max: 7,
  duration: 1500
})

export const Toaster = () => {
  return (
    <Portal>
      <ChakraToaster
        toaster={toaster}
        margin={'auto'}
        textAlign={'center'}
        width={300}
      >
        {(toast) => (
          <Toast.Root
            background='bg.inverted/60'
            color='fg.inverted'
            backdropFilter={'blur(5px)'}
            padding={'2'}
          >
            <Stack gap='0' flex='1' maxWidth='100%'>
              {toast.title && <Toast.Title>{toast.title}</Toast.Title>}
              {toast.description && (
                <Toast.Description>{toast.description}</Toast.Description>
              )}
            </Stack>
            {toast.action && (
              <Toast.ActionTrigger>{toast.action.label}</Toast.ActionTrigger>
            )}
            {toast.meta?.closable && (
              <Toast.CloseTrigger padding={0} width={'18px'} />
            )}
          </Toast.Root>
        )}
      </ChakraToaster>
    </Portal>
  )
}
