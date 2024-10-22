import { CoordinateForm } from '@/components/coordinateForm'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Navigate } from 'react-router-dom'

import { useStorage } from '@plasmohq/storage/hook'

export const Home = () => {
  const [submitted] = useStorage<ValidationResult>('submitted')

  if (submitted?.isValid) {
    return <Navigate to='/results' replace />
  }

  return <CoordinateForm />
}
