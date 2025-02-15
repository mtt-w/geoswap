import { Navbar } from '@/components/layout'
import { Toaster } from '@/components/ui'
import { Flex } from '@chakra-ui/react'
import React from 'react'
import { Outlet } from 'react-router-dom'

const AppWrapper = React.memo(() => {
  return (
    <>
      <Flex flexDirection={'column'} gap={4} minHeight={600}>
        {/* <Navbar /> */}
        <Flex
          paddingInline={5}
          paddingBottom={5}
          flex={1}
          flexDirection={'column'}
        >
          <Outlet />
        </Flex>
      </Flex>
      <Toaster />
    </>
  )
})

export { AppWrapper }
