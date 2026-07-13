import { authClient } from '@/lib/authClient'
import {
  Button,
  ButtonGroup,
  ClientOnly,
  Skeleton,
  Span
} from '@chakra-ui/react'
import { Link } from 'react-router'

const AuthButton = () => {
  const { data: session, isPending } = authClient.useSession()
  const isSignedIn = Boolean(session)
  const label = isSignedIn ? 'Account' : 'Log in'
  return (
    <ClientOnly
      fallback={
        <Skeleton width={{ base: '8', md: '40' }} height='8' rounded='md' />
      }
    >
      <ButtonGroup gap={1}>
        <Button
          aria-label={label}
          asChild
          disabled={isPending}
          rounded='md'
          size={isSignedIn ? 'xs' : '2xs'}
          variant={isSignedIn ? 'solid' : 'ghost'}
        >
          <Link to={isSignedIn ? '/account' : '/login'}>
            <Span hideBelow='md'>{label}</Span>
          </Link>
        </Button>
        {!isSignedIn && (
          <Button
            aria-label={label}
            asChild
            colorPalette={'gray'}
            disabled={isPending}
            rounded='md'
            size='2xs'
            variant='solid'
          >
            <Link to={'/signup'}>Sign up</Link>
          </Button>
        )}
      </ButtonGroup>
    </ClientOnly>
  )
}

export { AuthButton }
