import { AppShell, ProFeatureAccess } from '@/components/app'
import { BulkWorkbench } from '@/components/bulk'
import { primaryButtonStyle } from '@/components/landing/primitives'
import { appSessionContext } from '@/lib/appUser.server'
import { allFormatOptions } from '@/lib/bulk/convertRows'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { hasTier } from '@/lib/entitlements.server'
import { getCoordinatePreferences } from '@/lib/preferences.server'
import { routeErrorMessage } from '@/lib/routeError'
import { Alert, Button, Flex } from '@chakra-ui/react'
import { LuFileSpreadsheet } from 'react-icons/lu'
import { href, isRouteErrorResponse, Link } from 'react-router'

import type { Route } from './+types/bulk'

export const meta: Route.MetaFunction = () => [
  { title: 'Bulk conversion — GeoSwap' }
]

const title = 'Bulk conversion'
const description =
  'Convert up to 10,000 coordinates while keeping every original field.'

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)
  const { user, userId } = context.get(appSessionContext)

  // The destination is visible to every signed-in user; only Pro/Team get the
  // workbench. /api/convert/bulk enforces the same tier independently.
  if (!hasTier(user.tier, 'pro')) {
    return { user, access: 'upgrade' as const }
  }

  // Bulk has the basic precision levels only, so it starts from the basic
  // level even when the user tunes precision per format.
  const { basicPrecision, padDecimals } = await getCoordinatePreferences(
    env,
    userId
  )

  return {
    user,
    access: 'granted' as const,
    defaults: { padDecimals, precision: basicPrecision },
    formatOptions: allFormatOptions
  }
}

export default function Bulk({ loaderData }: Route.ComponentProps) {
  if (loaderData.access === 'upgrade') {
    return (
      <AppShell
        description={description}
        fill
        title={title}
        user={loaderData.user}
      >
        <ProFeatureAccess
          description='Upload a CSV or GeoJSON file and convert every coordinate in it at once.'
          features={[
            'Convert up to 10,000 coordinates per file',
            'Map coordinate columns from CSV or GeoJSON',
            'Choose output formats, precision, and axis order',
            'Download results as CSV or GeoJSON with every original field'
          ]}
          icon={LuFileSpreadsheet}
          tier={loaderData.user.tier}
          title='Bulk conversion is a Pro feature'
        />
      </AppShell>
    )
  }

  return (
    <BulkWorkbench
      defaults={loaderData.defaults}
      description={description}
      formatOptions={loaderData.formatOptions}
      title={title}
      user={loaderData.user}
    />
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Keep the route hidden while web auth is disabled: defer 404s to the root
  // boundary so /bulk looks like any other unknown page.
  if (isRouteErrorResponse(error) && error.status === 404) {
    throw error
  }

  const status = isRouteErrorResponse(error) ? error.status : 500
  const fallback = 'The bulk conversion page could not be loaded.'
  const message = isRouteErrorResponse(error)
    ? routeErrorMessage(error.data, fallback)
    : error instanceof Error
      ? error.message
      : fallback

  return (
    <AppShell description={description} title={title}>
      <Alert.Root status='error' variant='subtle' rounded='xl'>
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            Bulk conversion is unavailable (error {status})
          </Alert.Title>
          <Alert.Description>{message}</Alert.Description>
        </Alert.Content>
      </Alert.Root>
      <Flex flexWrap='wrap' gap={3}>
        <Button asChild colorPalette='blue' css={primaryButtonStyle} size='sm'>
          <Link reloadDocument to={href('/bulk')}>
            Try again
          </Link>
        </Button>
        <Button asChild size='sm' variant='outline'>
          <Link to={href('/convert')}>Back to Convert</Link>
        </Button>
      </Flex>
    </AppShell>
  )
}
