import { AuthPage, ForgotPasswordForm } from '@/components/auth'
import { appEntryPath } from '@/lib/appEntry'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { getSession } from '@/lib/session.server'
import { Link as ChakraLink } from '@chakra-ui/react'
import { href, Link, redirect } from 'react-router'

import type { Route } from './+types/forgotPassword'

export const meta: Route.MetaFunction = () => [
  { title: 'Reset password | GeoSwap' }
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

export default function ForgotPassword() {
  return (
    <AuthPage
      title='Reset your password'
      description="Enter your account's email and we'll send you a reset link."
      footer={
        <>
          Remembered it?{' '}
          <ChakraLink color='blue.fg' fontWeight='semibold' asChild>
            <Link to={href('/login')}>Sign in</Link>
          </ChakraLink>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthPage>
  )
}
