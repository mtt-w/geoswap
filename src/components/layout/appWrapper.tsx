import React from 'react'
import { Navbar } from '@/components/layout'
import { Toaster } from '@/components/ui'
import { Box, Flex } from '@chakra-ui/react'
import { Outlet } from 'react-router'

const AppWrapper = () => {
  return (
    <>
      <Navbar />
      <Flex padding={4} flexDirection={'column'} gap={4}>
        <Outlet />
      </Flex>
      <Toaster />
    </>
  )
}

export { AppWrapper }
