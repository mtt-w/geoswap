import { useEffect, useState } from 'react'
import { CoordinateForm } from '@/components/coordinateForm'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Navigate } from 'react-router-dom'

export const Home = () => {
  const { value: submitted } = useStorage(storeSubmitted)

  if (submitted?.isValid) {
    return <Navigate to='/results' replace />
  }

  return <CoordinateForm />
}
