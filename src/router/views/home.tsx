import { useEffect, useState } from 'react'
import { CoordinateForm } from '@/components/coordinateForm'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Box } from '@chakra-ui/react'
import { Navigate } from 'react-router'

export const Home = () => {
  const { value: submitted } = useStorage(storeSubmitted)

  if (submitted && !('error' in submitted)) {
    return <Navigate to='/results' replace />
  }

  return (
    <Box>
      <CoordinateForm />
      {submitted && 'error' in submitted && (
        <Alert title='' status='info' variant='surface' colorPalette='orange'>
          {submitted.error.message}
        </Alert>
      )}
    </Box>
  )
}
