import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'

const AppWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <Flex minHeight='100svh' flexDirection='column'>
      {children}
    </Flex>
  )
}

export { AppWrapper }
