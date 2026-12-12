import { BulkWorkbench } from '@/components/bulk'
import { getPreferredExtensionStore, LandingNav } from '@/components/landing'
import { allFormatOptions } from '@/lib/bulk/convertRows'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { useLocalPreferences } from '@/lib/localPreferences'
import { routeErrorMessage } from '@/lib/routeError'
import { Alert, Box, Button, Flex } from '@chakra-ui/react'
import { href, isRouteErrorResponse, Link } from 'react-router'

import type { Route } from './+types/bulk'

const canonicalUrl = 'https://geoswap.io/bulk'
const title = 'Bulk conversion'

export const meta: Route.MetaFunction = () => [
  { title: 'Bulk conversion | GeoSwap' },
  {
    name: 'description',
    content:
      'Convert up to 10,000 coordinates from CSV, TXT, or GeoJSON in your browser while keeping every original field. Free, no account needed.'
  },
  { tagName: 'link', rel: 'canonical', href: canonicalUrl }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)

  return {
    authEnabled: await isAuthEnabled(env, request),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    ),
    formatOptions: allFormatOptions
  }
}

export default function Bulk({ loaderData }: Route.ComponentProps) {
  const { preferences } = useLocalPreferences()

  return (
    <BulkWorkbench
      authEnabled={loaderData.authEnabled}
      defaults={{
        order: preferences.coordinateOrder,
        outputFormats: preferences.outputFormats,
        padDecimals: preferences.padDecimals,
        precision: preferences.basicPrecision
      }}
      formatOptions={loaderData.formatOptions}
      preferredStore={loaderData.preferredStore}
      title={title}
    />
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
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
    <Box minHeight='100svh' background='bg.page'>
      <LandingNav authEnabled={false} preferredStore='chrome' />
      <Box as='main' maxWidth='720px' marginX='auto' paddingX={6} paddingY={10}>
        <Alert.Root status='error' variant='subtle' rounded='xl'>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              Bulk conversion is unavailable (error {status})
            </Alert.Title>
            <Alert.Description>{message}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
        <Flex flexWrap='wrap' gap={3} marginTop={4}>
          <Button layerStyle='raised' asChild colorPalette='blue' size='sm'>
            <Link reloadDocument to={href('/bulk')}>
              Try again
            </Link>
          </Button>
          <Button asChild size='sm' variant='outline'>
            <Link to={href('/convert')}>Back to Converter</Link>
          </Button>
        </Flex>
      </Box>
    </Box>
  )
}
