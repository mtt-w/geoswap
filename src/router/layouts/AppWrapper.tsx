import { Navbar } from '@/components'
import { ColorModeButton } from '@/components/ui'
import { Box, Flex } from '@chakra-ui/react'
import React from 'react'
import { Outlet } from 'react-router-dom'

const AppWrapper = () => {
  return (
    <Flex padding={5} flexDirection={'column'} gap={4} minHeight={500}>
      <Navbar />
      <Outlet />
    </Flex>
  )
}

export { AppWrapper }
