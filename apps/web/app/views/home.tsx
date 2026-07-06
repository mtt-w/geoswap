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
import { Box } from '@chakra-ui/react'
import type { MetaFunction } from 'react-router'

export const meta: MetaFunction = () => [
  { title: 'GeoSwap — A smarter coordinate converter' },
  {
    name: 'description',
    content:
      'GeoSwap parses freeform text, detects the format, and converts between the coordinate systems you actually use — DD, DMS, UTM, MGRS and more.'
  }
]

export default function Home() {
  return (
    <Box minHeight='100svh' background={surfaceColor} scrollBehavior='smooth'>
      <LandingNav />
      <Hero />
      <Features />
      <UseCases />
      <Pricing />
      <Accuracy />
      <Footer />
    </Box>
  )
}
