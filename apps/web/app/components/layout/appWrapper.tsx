import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui'
import { Flex } from '@chakra-ui/react'

const AppWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <Flex flexDirection='column' minHeight='100svh'>
      <Toaster />
      {children}
    </Flex>
  )
}

export { AppWrapper }
