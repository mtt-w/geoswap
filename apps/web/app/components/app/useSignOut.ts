import { useState } from 'react'
import { toaster } from '@/components/ui'
import { authClient } from '@/lib/authClient'
import { href, useNavigate } from 'react-router'

// Signs out, refreshes the client session, and returns home. Failures keep the
// user where they are and surface the shared error toast.
export const useSignOut = () => {
  const navigate = useNavigate()
  const { refetch: refetchSession } = authClient.useSession()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const signOut = async () => {
    setIsSigningOut(true)

    try {
      const result = await authClient.signOut()

      if (result.error) {
        throw new Error(result.error.message)
      }

      await refetchSession()
      navigate(href('/'), { replace: true })
    } catch {
      toaster.create({
        type: 'error',
        title: 'Could not sign out',
        description: 'Please try again.'
      })
      setIsSigningOut(false)
    }
  }

  return { isSigningOut, signOut }
}
