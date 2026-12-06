import { useState } from 'react'
import { AuthPage, ResetPasswordForm } from '@/components/auth'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Alert, Button, Skeleton, Stack } from '@chakra-ui/react'
import { LuCircleAlert } from 'react-icons/lu'
import { href, Link } from 'react-router'

import type { Route } from './+types/resetPassword'

export const meta: Route.MetaFunction = () => [
  { title: 'Choose a new password | GeoSwap' }
]

// A signed-in user may still reset, so there's no session redirect.
export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.get(cloudflareContext).env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  return null
}

// The emailed link carries the token in the fragment (#token=…), which never
// reaches the server, so the browser reads it here. It stays in the address
// bar until the link is spent, so a refresh still works.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  await serverLoader()

  const fragment = new URLSearchParams(window.location.hash.slice(1))

  return { token: fragment.get('token')?.trim() || null }
}

// Once the reset succeeds or the server rejects the token, the link is
// spent: drop it from the address bar and history.
const forgetToken = () =>
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + window.location.search
  )

clientLoader.hydrate = true as const

const title = 'Choose a new password'
const description = 'Pick a new password for your GeoSwap account.'

// The server can't see the token, so until the browser reads it the panel
// holds placeholders the size of the form.
export function HydrateFallback() {
  return (
    <AuthPage title={title} description={description}>
      <Stack gap={4}>
        <Skeleton height='88px' rounded='md' />
        <Skeleton height='40px' rounded='md' />
      </Stack>
    </AuthPage>
  )
}

const ExpiredLink = () => (
  <Stack gap={4}>
    <Alert.Root status='error' variant='subtle'>
      <Alert.Indicator>
        <LuCircleAlert />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>This link has expired</Alert.Title>
        <Alert.Description>
          Reset links work once and expire after 1 hour. Ask for a new one.
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
    <Button layerStyle='raised' asChild colorPalette='blue' rounded='md'>
      <Link to={href('/forgot-password')}>Send a new link</Link>
    </Button>
  </Stack>
)

export default function ResetPassword({ loaderData }: Route.ComponentProps) {
  // Set when the server rejects the token as used or expired.
  const [isExpired, setIsExpired] = useState(false)
  const token = isExpired ? null : loaderData.token

  return (
    <AuthPage title={title} description={description}>
      {token ? (
        <ResetPasswordForm
          token={token}
          onExpired={() => {
            forgetToken()
            setIsExpired(true)
          }}
          onReset={forgetToken}
        />
      ) : (
        <ExpiredLink />
      )}
    </AuthPage>
  )
}
