import React from 'react'
import { Kbd } from '@chakra-ui/react'

export const HelperText = React.memo(() => {
  return (
    <>
      <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>space</Kbd> separated
    </>
  )
})
