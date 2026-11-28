import { appEntryPath } from '@/lib/appEntry'
import { authClient } from '@/lib/authClient'
import { Button, ButtonGroup, ClientOnly, Skeleton } from '@chakra-ui/react'
import { Link } from 'react-router'

const AuthButton = () => {
  const { data: session, isPending } = authClient.useSession()
  const isSignedIn = Boolean(session)
  const label = isSignedIn ? 'Open app' : 'Log in'
  return (
    <ClientOnly fallback={<Skeleton width='28' height='6' rounded='md' />}>
      <ButtonGroup gap={1}>
        <Button
          asChild
          disabled={isPending}
          rounded='md'
          size={isSignedIn ? 'xs' : '2xs'}
          variant={isSignedIn ? 'solid' : 'ghost'}
        >
          <Link to={isSignedIn ? appEntryPath : '/login'}>{label}</Link>
        </Button>
        {!isSignedIn && (
          <Button
            asChild
            colorPalette='gray'
            disabled={isPending}
            rounded='md'
            size='2xs'
            variant='solid'
          >
            <Link to='/signup'>Sign up</Link>
          </Button>
        )}
      </ButtonGroup>
    </ClientOnly>
  )
}

export { AuthButton }
