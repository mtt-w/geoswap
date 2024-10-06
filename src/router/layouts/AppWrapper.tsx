import { Navbar } from '@/components'
import { Box, Flex } from '@chakra-ui/react'
import React from 'react'
import { Outlet } from 'react-router-dom'

const AppWrapper = React.memo(() => {
  return (
    <Flex flexDirection={'column'} gap={4} minHeight={500}>
      <Navbar />
      <Flex paddingInline={5} flex={1} flexDirection={'column'}>
        <Outlet />
      </Flex>
    </Flex>
  )
})

export { AppWrapper }
