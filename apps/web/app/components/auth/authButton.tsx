import { appEntryPath } from '@/lib/appEntry'
import { authClient } from '@/lib/authClient'
import { Button, ClientOnly, Skeleton } from '@chakra-ui/react'
import { href, Link } from 'react-router'

const AuthButton = () => {
  const { data: session, isPending } = authClient.useSession()
  const isSignedIn = Boolean(session)

  return (
    <ClientOnly fallback={<Skeleton width='16' height='9' rounded='md' />}>
      {isPending ? (
        <Skeleton width='16' height='9' rounded='md' />
      ) : (
        <Button
          asChild
          paddingX={{ base: 2, sm: 3.5 }}
          rounded='md'
          size='sm'
          variant={isSignedIn ? 'solid' : 'ghost'}
        >
          <Link to={isSignedIn ? appEntryPath : href('/login')}>
            {isSignedIn ? 'Open app' : 'Sign in'}
          </Link>
        </Button>
      )}
    </ClientOnly>
  )
}

export { AuthButton }
