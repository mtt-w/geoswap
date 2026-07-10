import 'maplibre-gl/dist/maplibre-gl.css'

import {
  Accuracy,
  Features,
  Footer,
  Hero,
  LandingNav,
  Pricing,
  surfaceColor,
  UseCases
} from '@/components/landing'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Box } from '@chakra-ui/react'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/home'

export const meta: MetaFunction = () => [
  { title: 'GeoSwap — A smarter coordinate converter' },
  {
    name: 'description',
    content:
      'GeoSwap parses freeform text, detects the format, and converts between the coordinate systems you actually use — DD, DMS, UTM, MGRS and more.'
  }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    authEnabled: await isAuthEnabled(context.cloudflare.env, request)
  }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <Box minHeight='100svh' background={surfaceColor} scrollBehavior='smooth'>
      <LandingNav authEnabled={loaderData.authEnabled} />
      <Hero />
      <Features />
      <UseCases />
      <Pricing />
      <Accuracy />
      <Footer />
    </Box>
  )
}
