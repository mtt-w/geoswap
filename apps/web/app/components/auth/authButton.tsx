import { useState } from 'react'
import { toaster } from '@/components/ui'
import { authClient } from '@/lib/authClient'
import { Button, ClientOnly, Icon, Skeleton, Span } from '@chakra-ui/react'
import { LuLogIn, LuLogOut } from 'react-icons/lu'

const AuthButtonContent = () => {
  const { data: session, isPending } = authClient.useSession()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isSignedIn = Boolean(session)

  const handleAuth = async () => {
    setIsSubmitting(true)

    try {
      const result = isSignedIn
        ? await authClient.signOut()
        : await authClient.signIn.social({
            provider: 'google',
            callbackURL: '/'
          })

      if (result.error) {
        throw new Error(result.error.message)
      }
    } catch {
      toaster.create({
        type: 'error',
        title: isSignedIn ? 'Could not sign out' : 'Could not sign in',
        description: 'Please try again.'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const label = isSignedIn ? 'Sign out' : 'Sign in with Google'

  return (
    <Button
      aria-label={label}
      disabled={isPending}
      loading={isSubmitting}
      onClick={handleAuth}
      paddingX={{ base: 2.5, md: 3.5 }}
      rounded='md'
      size='sm'
      variant='ghost'
    >
      <Icon>{isSignedIn ? <LuLogOut /> : <LuLogIn />}</Icon>
      <Span hideBelow='md'>{label}</Span>
    </Button>
  )
}

const AuthButton = () => (
  <ClientOnly
    fallback={
      <Skeleton width={{ base: '8', md: '40' }} height='8' rounded='md' />
    }
  >
    <AuthButtonContent />
  </ClientOnly>
)

export { AuthButton }
