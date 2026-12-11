import 'maplibre-gl/dist/maplibre-gl.css'

import { DocumentPage } from '@/components/document'
import {
  ExtensionInstallButton,
  getPreferredExtensionStore,
  HeroConverter
} from '@/components/landing'
import { Box, Flex, Heading, Text } from '@chakra-ui/react'
import { useSearchParams } from 'react-router'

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

export async function loader({ request }: Route.LoaderArgs) {
  return {
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function PublicConvert({ loaderData }: Route.ComponentProps) {
  const { preferredStore } = loaderData
  const [searchParams, setSearchParams] = useSearchParams()
  const initialInput = searchParams.get('q')?.trim() || undefined

  return (
    <DocumentPage preferredStore={preferredStore}>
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
        <HeroConverter
          flowsInPage
          initialInput={initialInput}
          onInputChange={(value) => {
            const trimmed = value.trim()
            setSearchParams(trimmed ? { q: trimmed } : {}, {
              preventScrollReset: true,
              replace: true
            })
          }}
        />
      </Box>
    </DocumentPage>
  )
}
