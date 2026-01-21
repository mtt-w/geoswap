import { useEffect, useState } from 'react'
import { CoordinateForm } from '@/components/coordinateForm'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Navigate } from 'react-router'

export const Home = () => {
  const { value: submitted } = useStorage(storeSubmitted)

  if (submitted && !('error' in submitted)) {
    return <Navigate to='/results' replace />
  }

  return <CoordinateForm />
}
