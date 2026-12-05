import { AuthForm, AuthPage } from '@/components/auth'
import { appEntryPath } from '@/lib/appEntry'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { getSession } from '@/lib/session.server'
import { Link as ChakraLink, Text } from '@chakra-ui/react'
import { href, Link, redirect } from 'react-router'

import type { Route } from './+types/signup'

export const meta: Route.MetaFunction = () => [
  { title: 'Create account | GeoSwap' }
]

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

export default function Signup() {
  return (
    <AuthPage
      title='Create your account'
      description='Start with a free GeoSwap account.'
      footer={
        <Text color='fg.muted' fontSize='sm'>
          Already have an account?{' '}
          <ChakraLink color='blue.fg' fontWeight='semibold' asChild>
            <Link to={href('/login')}>Sign in</Link>
          </ChakraLink>
        </Text>
      }
    >
      <AuthForm mode='signup' />
    </AuthPage>
  )
}
