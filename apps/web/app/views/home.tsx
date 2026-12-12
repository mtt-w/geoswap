import 'maplibre-gl/dist/maplibre-gl.css'

import {
  Footer,
  Formats,
  getPreferredExtensionStore,
  Hero,
  LandingNav,
  TrustStrip,
  UseCases
} from '@/components/landing'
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

export async function loader({ request }: Route.LoaderArgs) {
  return {
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <Box minHeight='100svh' background='bg.page' scrollBehavior='smooth'>
      <LandingNav preferredStore={loaderData.preferredStore} />
      <Hero preferredStore={loaderData.preferredStore} />
      <TrustStrip />
      <Formats />
      <UseCases />
      <Footer preferredStore={loaderData.preferredStore} />
    </Box>
  )
}
