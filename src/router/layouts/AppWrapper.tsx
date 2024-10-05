import { Navbar } from '@/components'
import { ColorModeButton } from '@/components/ui'
import { Box } from '@chakra-ui/react'
import React from 'react'
import { Outlet } from 'react-router-dom'

const AppWrapper = () => {
  return (
    <Box padding={5}>
      <Navbar />
      <Outlet />
    </Box>
  )
}

export { AppWrapper }
