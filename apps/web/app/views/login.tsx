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

  return {
    verificationError: error
      ? error === 'TOKEN_EXPIRED'
        ? ('expired' as const)
        : ('invalid' as const)
      : null
  }
}

export default function Login({ loaderData }: Route.ComponentProps) {
  const { verificationError } = loaderData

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
        {verificationError ? (
          <Alert.Root status='error' variant='subtle'>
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
