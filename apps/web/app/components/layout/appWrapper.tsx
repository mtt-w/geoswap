import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui'
import { Flex } from '@chakra-ui/react'

const AppWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <Flex minHeight='100svh' flexDirection='column'>
      <Toaster />
      {children}
    </Flex>
  )
}

export { AppWrapper }
