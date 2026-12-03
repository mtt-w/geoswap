import { Navbar } from '@/components/layout/navbar'
import { Toaster } from '@/components/ui'
import { Flex } from '@chakra-ui/react'
import { Outlet } from 'react-router'

// Like the web app: the sunken chrome the top bar sits on, and the surface
// panel each page lives on, inset into it.
const AppWrapper = () => (
  <Flex flexDirection='column' height='100svh' background='bg.sunken'>
    <Navbar />
    <Flex
      as='main'
      flexDirection='column'
      flex={1}
      overflow='hidden'
      marginBottom={2}
      background='bg.surface'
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
