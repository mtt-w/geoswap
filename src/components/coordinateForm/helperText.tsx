import { Kbd } from '@chakra-ui/react'
import React from 'react'

export const HelperText = React.memo(() => {
  return (
    <>
      <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>space</Kbd> separated
    </>
  )
})
