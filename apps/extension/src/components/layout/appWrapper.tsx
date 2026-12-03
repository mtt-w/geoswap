import { Navbar } from '@/components/layout/navbar'
import { Toaster } from '@/components/ui'
import { Flex } from '@chakra-ui/react'
import { surfaceColor } from '@geoswap/ui/converter'
import { Outlet } from 'react-router'

// The web app's two surfaces: the chrome the top bar sits on, and the panel
// each page lives on, inset into it.
export const chromeColor = { base: 'gray.100', _dark: 'gray.950' }

const AppWrapper = () => (
  <Flex flexDirection='column' height='100svh' background={chromeColor}>
    <Navbar />
    <Flex
      as='main'
      flexDirection='column'
      flex={1}
      overflow='hidden'
      marginBottom={2}
      background={surfaceColor}
      borderWidth={1}
      borderColor='border'
      boxShadow='xs'
      marginX={2}
      rounded='xl'
    >
      <Outlet />
    </Flex>
    <Toaster />
  </Flex>
)

export { AppWrapper }
