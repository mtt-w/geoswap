import 'maplibre-gl/dist/maplibre-gl.css'

import { DocumentPage } from '@/components/document'
import {
  ExtensionInstallButton,
  getPreferredExtensionStore,
  HeroConverter
} from '@/components/landing'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { homepagePreviewToken } from '@/lib/geocode/preview.server'
import { Box, Flex, Heading, Text } from '@chakra-ui/react'

import type { Route } from './+types/publicConvert'

// Preview deployments point search engines at the production page too.
const canonicalUrl = 'https://geoswap.io/convert'

export const meta: Route.MetaFunction = () => [
  { title: 'Coordinate converter | GeoSwap' },
  {
    name: 'description',
    content:
      'Convert coordinates between 16 formats, including DD, DMS, UTM and MGRS. Paste them in any format and GeoSwap detects it and shows both readings when the lat/lng order is ambiguous. Free, no account needed.'
  },
  { tagName: 'link', rel: 'canonical', href: canonicalUrl }
]

// The public converter: the homepage's, on a page of its own. It needs no
// account, so the auth flag only decides what the nav shows.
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

export default function PublicConvert({ loaderData }: Route.ComponentProps) {
  const { authEnabled, locationToken, preferredStore } = loaderData

  return (
    <DocumentPage authEnabled={authEnabled} preferredStore={preferredStore}>
      <Box
        maxWidth='1280px'
        paddingTop={{ base: 10, md: 14 }}
        paddingBottom={{ base: '56px', md: '96px' }}
        marginX='auto'
        paddingX={6}
      >
        <Flex
          alignItems={{ md: 'flex-end' }}
          justifyContent='space-between'
          flexWrap='wrap'
          gap={{ base: 5, md: 8 }}
          paddingBottom={{ base: 7, md: 8 }}
        >
          <Flex flexDirection='column' gap={3} maxWidth='640px'>
            <Heading
              as='h1'
              fontSize={{ base: '30px', md: '40px' }}
              fontWeight='semibold'
              lineHeight='1.1'
              letterSpacing='-0.03em'
            >
              Coordinate converter
            </Heading>
            <Text
              color='fg.muted'
              fontSize={{ base: 'md', md: '17px' }}
              lineHeight='1.55'
            >
              Paste coordinates in any format. GeoSwap detects it, shows both
              readings when the order is ambiguous, and converts to 16 formats.
            </Text>
          </Flex>
          <ExtensionInstallButton
            paddingX={{ base: 3.5, sm: 5 }}
            fontSize={{ base: 'sm', sm: 'md' }}
            colorPalette='blue'
            layerStyle='raised'
            label='Add to browser, free'
            rounded='md'
            showIcon={false}
            size='lg'
            store={preferredStore}
          />
        </Flex>
        <HeroConverter flowsInPage locationToken={locationToken} />
      </Box>
    </DocumentPage>
  )
}
