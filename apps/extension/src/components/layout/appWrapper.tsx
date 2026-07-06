import React from 'react'
import { Navbar } from '@/components/layout'
import { Toaster } from '@/components/ui'
import { Box, Flex } from '@chakra-ui/react'
import { Outlet } from 'react-router'

const AppWrapper = () => {
  return (
    <Flex flexDirection={'column'} minHeight={'100svh'}>
      <Navbar />
      <Outlet />
      <Toaster />
    </Flex>
  )
}

export { AppWrapper }
