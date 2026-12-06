import { AuthPage, ResetPasswordForm } from '@/components/auth'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Alert, Button, Stack } from '@chakra-ui/react'
import { LuCircleAlert } from 'react-icons/lu'
import { href, Link } from 'react-router'

import type { Route } from './+types/resetPassword'

export const meta: Route.MetaFunction = () => [
  { title: 'Choose a new password | GeoSwap' }
]

// The emailed link goes through /api/auth/reset-password/:token, which
// redirects here with ?token= when it's valid or ?error=INVALID_TOKEN when it
// isn't. A signed-in user may still reset, so there's no session redirect.
export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.get(cloudflareContext).env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  const params = new URL(request.url).searchParams
  const token = params.get('error') ? null : params.get('token')

  return { token: token?.trim() || null }
}

export default function ResetPassword({ loaderData }: Route.ComponentProps) {
  const { token } = loaderData

  return (
    <AuthPage
      title='Choose a new password'
      description='Pick a new password for your GeoSwap account.'
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Stack gap={4}>
          <Alert.Root status='error' variant='subtle'>
            <Alert.Indicator>
              <LuCircleAlert />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>This link has expired</Alert.Title>
              <Alert.Description>
                Reset links work once and expire after 1 hour. Ask for a new
                one.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
          <Button layerStyle='raised' asChild colorPalette='blue' rounded='md'>
            <Link to={href('/forgot-password')}>Send a new link</Link>
          </Button>
        </Stack>
      )}
    </AuthPage>
  )
}
