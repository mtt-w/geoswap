import 'maplibre-gl/dist/maplibre-gl.css'

import {
  Footer,
  Formats,
  getPreferredExtensionStore,
  Hero,
  LandingNav,
  Pricing,
  TrustStrip,
  UseCases
} from '@/components/landing'
import { pageColor } from '@/components/landing/primitives'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Box } from '@chakra-ui/react'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/home'

export const meta: MetaFunction = () => [
  { title: 'GeoSwap — A smarter coordinate converter' },
  {
    name: 'description',
    content:
      'Paste coordinates in any format and GeoSwap detects it, shows both lat/lng and lng/lat readings when the order is ambiguous, and converts to 16 formats including DD, DMS, UTM and MGRS.'
  }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    authEnabled: await isAuthEnabled(context.cloudflare.env, request),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <Box minHeight='100svh' background={pageColor} scrollBehavior='smooth'>
      <LandingNav
        authEnabled={loaderData.authEnabled}
        preferredStore={loaderData.preferredStore}
      />
      <Hero preferredStore={loaderData.preferredStore} />
      <TrustStrip />
      <Formats />
      <UseCases />
      <Pricing />
      <Footer preferredStore={loaderData.preferredStore} />
    </Box>
  )
}
