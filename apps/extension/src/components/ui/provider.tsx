'use client'

import { ColorModeProvider } from '@/components/ui'
import { system } from '@/theme'
import { ChakraProvider } from '@chakra-ui/react'

export function Provider(props: React.PropsWithChildren) {
  return (
    <ChakraProvider value={system}>
      <ColorModeProvider>{props.children}</ColorModeProvider>
    </ChakraProvider>
  )
}
