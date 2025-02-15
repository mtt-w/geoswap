import { CoordinateForm } from '@/components/coordinateForm'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

export const Home = () => {
  // const [submitted] = useStorage<ValidationResult>('submitted')
  const thing = storeSubmitted.watch((val) => {
    return val
  })

  useEffect(() => {
    thing
  }, [thing])
  // if (submitted?.isValid) {
  //   return <Navigate to='/results' replace />
  // }

  return (
    <button
      onClick={async () => {
        storeSubmitted.setValue({})
      }}
    >
      hi
    </button>
  )
  // return <CoordinateForm />
}
