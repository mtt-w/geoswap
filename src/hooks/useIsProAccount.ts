import { useEffect, useState } from 'react'

// Define the User type (you can modify this based on your data structure)
interface User {
  name?: string
  isPro?: boolean
}

const useIsProAccount = (user?: User | null): boolean => {
  const [isPro, setIsPro] = useState<boolean>(false)

  useEffect(() => {
    if (user && typeof user.isPro === 'boolean') {
      setIsPro(user.isPro)
    } else {
      setIsPro(false) // Default to non-pro if user is null or invalid
    }
  }, [user])

  return isPro
}

export default useIsProAccount
