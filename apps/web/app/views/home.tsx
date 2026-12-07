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
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { homepagePreviewToken } from '@/lib/geocode/preview.server'
import { Box } from '@chakra-ui/react'

import type { Route } from './+types/home'

export const meta: Route.MetaFunction = () => [
  { title: 'GeoSwap | A smarter coordinate converter' },
  {
    name: 'description',
    content:
      'Paste coordinates in any format and GeoSwap detects it, shows both lat/lng and lng/lat readings when the order is ambiguous, and converts to 16 formats including DD, DMS, UTM and MGRS.'
  }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)

  return {
    authEnabled: await isAuthEnabled(env, request),
    // Null unless the location preview is on for this host.
    locationToken: await homepagePreviewToken(env, request),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <Box minHeight='100svh' background='bg.page' scrollBehavior='smooth'>
      <LandingNav
        authEnabled={loaderData.authEnabled}
        preferredStore={loaderData.preferredStore}
      />
      <Hero
        locationToken={loaderData.locationToken}
        preferredStore={loaderData.preferredStore}
      />
      <TrustStrip />
      <Formats />
      <UseCases />
      {/* Pricing sells Pro, which needs an account, so it waits for auth. */}
      {loaderData.authEnabled && (
        <Pricing preferredStore={loaderData.preferredStore} />
      )}
      <Footer
        authEnabled={loaderData.authEnabled}
        preferredStore={loaderData.preferredStore}
      />
    </Box>
  )
}
