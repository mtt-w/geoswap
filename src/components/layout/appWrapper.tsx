import React from 'react'
import { Navbar } from '@/components/layout'
import { Toaster } from '@/components/ui'
import { Box, Flex } from '@chakra-ui/react'
import { Outlet } from 'react-router'

const AppWrapper = () => {
  return (
    <Flex minHeight={'100svh'} flexDirection={'column'}>
      <Navbar />
      <Outlet />
      <Toaster />
    </Flex>
  )
}

export { AppWrapper }
