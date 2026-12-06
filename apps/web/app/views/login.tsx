import { AuthForm, AuthPage } from '@/components/auth'
import { appEntryPath } from '@/lib/appEntry'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { getSession } from '@/lib/session.server'
import { Alert, Link as ChakraLink, Stack } from '@chakra-ui/react'
import { LuCircleAlert } from 'react-icons/lu'
import { href, Link, redirect } from 'react-router'

import type { Route } from './+types/login'

export const meta: Route.MetaFunction = () => [{ title: 'Sign in | GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.get(cloudflareContext).env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  // An emailed verification link that failed lands here with ?error=, such
  // as TOKEN_EXPIRED. A link that worked signs the user in, so the redirect
  // below takes them into the app. A failed link shows its error even when
  // someone is signed in: on a shared browser that can be another account,
  // and signing in here as the link's account emails it a fresh link.
  const error = new URL(request.url).searchParams.get('error')

  if (!error) {
    const session = await getSession(
      request,
      context.get(cloudflareContext).env
    )

    if (session) {
      throw redirect(appEntryPath)
    }
  }

  // Continue with Google that failed lands here too. Its codes are lower
  // case, such as access_denied when the user cancels at Google, and
  // account_not_linked for an email that already has an account: Google only
  // links from the account page, once signed in. Verification link codes are
  // upper case.
  if (error && error !== error.toUpperCase()) {
    return {
      googleError:
        error === 'account_not_linked'
          ? ('not-linked' as const)
          : error === 'access_denied'
            ? ('cancelled' as const)
            : ('failed' as const),
      verificationError: null
    }
  }

  return {
    googleError: null,
    verificationError: error
      ? error === 'TOKEN_EXPIRED'
        ? ('expired' as const)
        : ('invalid' as const)
      : null
  }
}

const googleErrors = {
  'not-linked': {
    title: 'This email already has a GeoSwap account',
    description:
      'Sign in with your password, then connect Google from your account page.'
  },
  cancelled: {
    title: 'Google sign-in was cancelled',
    description: 'Try again, or sign in with your email and password.'
  },
  failed: {
    title: "Couldn't sign in with Google",
    description: 'Try again, or sign in with your email and password.'
  }
}

export default function Login({ loaderData }: Route.ComponentProps) {
  const { googleError, verificationError } = loaderData

  return (
    <AuthPage
      title='Welcome back'
      description='Sign in to manage your GeoSwap account.'
      footer={
        <>
          New to GeoSwap?{' '}
          <ChakraLink color='blue.fg' fontWeight='semibold' asChild>
            <Link to={href('/signup')}>Create an account</Link>
          </ChakraLink>
        </>
      }
    >
      <Stack gap={5}>
        {googleError ? (
          <Alert.Root role='alert' status='error' variant='subtle'>
            <Alert.Indicator>
              <LuCircleAlert />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>{googleErrors[googleError].title}</Alert.Title>
              <Alert.Description>
                {googleErrors[googleError].description}
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}
        {verificationError ? (
          <Alert.Root role='alert' status='error' variant='subtle'>
            <Alert.Indicator>
              <LuCircleAlert />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>
                {verificationError === 'expired'
                  ? 'This verification link has expired'
                  : "This verification link didn't work"}
              </Alert.Title>
              <Alert.Description>
                Sign in and we'll email you a new one.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}
        <AuthForm mode='login' />
      </Stack>
    </AuthPage>
  )
}
