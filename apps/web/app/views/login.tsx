import { AuthForm, AuthPage } from '@/components/auth'
import { appEntryPath } from '@/lib/appEntry'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { getSession } from '@/lib/session.server'
import { Link as ChakraLink, Text } from '@chakra-ui/react'
import { href, Link, redirect } from 'react-router'

import type { Route } from './+types/login'

export const meta: Route.MetaFunction = () => [{ title: 'Sign in — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.get(cloudflareContext).env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  const session = await getSession(request, context.get(cloudflareContext).env)

  if (session) {
    throw redirect(appEntryPath)
  }

  return null
}

export default function Login() {
  return (
    <AuthPage
      title='Welcome back'
      description='Sign in to manage your GeoSwap account.'
      footer={
        <Text color='fg.muted' fontSize='sm'>
          New to GeoSwap?{' '}
          <ChakraLink color='blue.fg' fontWeight='semibold' asChild>
            <Link to={href('/signup')}>Create an account</Link>
          </ChakraLink>
        </Text>
      }
    >
      <AuthForm mode='login' />
    </AuthPage>
  )
}
