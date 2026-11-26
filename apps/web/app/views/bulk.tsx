import { AuthPage } from '@/components/auth'
import { BulkConversionForm } from '@/components/bulk'
import { allFormatOptions } from '@/lib/bulk/convertRows'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { routeErrorMessage } from '@/lib/routeError'
import { Alert, Button, Stack } from '@chakra-ui/react'
import {
  isRouteErrorResponse,
  Link,
  redirect,
  type MetaFunction
} from 'react-router'

import type { Route } from './+types/bulk'

export const meta: MetaFunction = () => [{ title: 'Bulk conversion — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.cloudflare.env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  try {
    await requireTier(request, context.cloudflare.env, 'pro')
  } catch (error) {
    if (error instanceof Response && error.status === 401) {
      throw redirect('/login')
    }

    throw error
  }

  return { formatOptions: allFormatOptions }
}

export default function Bulk({ loaderData }: Route.ComponentProps) {
  return (
    <AuthPage
      description='Convert up to 10,000 coordinates while keeping every original field.'
      maxWidth='5xl'
      title='Bulk conversion'
    >
      <BulkConversionForm formatOptions={loaderData.formatOptions} />
    </AuthPage>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const status = isRouteErrorResponse(error) ? error.status : 500
  const isTierRequired = status === 403
  const title = isTierRequired
    ? 'Bulk conversion is a Pro feature'
    : 'Bulk conversion is unavailable'
  const description = isTierRequired
    ? 'Your account does not currently include bulk conversion.'
    : 'The bulk conversion page could not be loaded.'
  const message = isRouteErrorResponse(error)
    ? routeErrorMessage(error.data, description)
    : error instanceof Error
      ? error.message
      : description

  return (
    <AuthPage description={description} title={title}>
      <Stack gap={4}>
        <Alert.Root status={isTierRequired ? 'info' : 'error'} variant='subtle'>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {isTierRequired
                ? 'Pro or Team access required'
                : `Error ${status}`}
            </Alert.Title>
            <Alert.Description>{message}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
        <Button asChild colorPalette='blue'>
          <Link to='/account'>Back to your account</Link>
        </Button>
      </Stack>
    </AuthPage>
  )
}
