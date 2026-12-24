import 'maplibre-gl/dist/maplibre-gl.css'

import { DocumentPage } from '@/components/document'
import {
  ExtensionInstallButton,
  getPreferredExtensionStore,
  HeroConverter
} from '@/components/landing'
import { socialMeta } from '@/lib/socialMeta'
import { Box, Flex, Heading, Text } from '@chakra-ui/react'
import { useSearchParams, type ShouldRevalidateFunction } from 'react-router'

import type { Route } from './+types/publicConvert'

export const convertQueryParam = 'q'

// Preview deployments point search engines at the production page too.
const canonicalUrl = 'https://geoswap.io/convert'

const metaTitle = 'Coordinate converter | GeoSwap'
const metaDescription =
  'Convert coordinates between 16 formats, including DD, DMS, UTM and MGRS. Paste them in any format and GeoSwap detects it and shows both readings when the lat/lng order is ambiguous. Free, no account needed.'

export const meta: Route.MetaFunction = () => [
  { title: metaTitle },
  { name: 'description', content: metaDescription },
  ...socialMeta(metaTitle, metaDescription),
  { tagName: 'link', rel: 'canonical', href: canonicalUrl }
]

export async function loader({ request }: Route.LoaderArgs) {
  return {
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

// Conversion input lives in ?q= and runs purely in the browser, so updating
// the query param on /convert needs no loader round trip.
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate
}) =>
  !formMethod &&
  currentUrl.pathname === nextUrl.pathname &&
  currentUrl.searchParams.get(convertQueryParam) !==
    nextUrl.searchParams.get(convertQueryParam)
    ? false
    : defaultShouldRevalidate

// Updates ?q= for a submitted coordinate without creating duplicate history
// entries when the trimmed value is already reflected in the URL.
export function nextConvertSearchParams(
  current: URLSearchParams,
  input: string
): URLSearchParams | null {
  const trimmed = input.trim()
  const existing = current.get(convertQueryParam)?.trim() ?? ''

  if (trimmed === existing) return null

  const next = new URLSearchParams(current)
  if (trimmed) {
    next.set(convertQueryParam, trimmed)
  } else {
    next.delete(convertQueryParam)
  }
  return next
}

export default function PublicConvert({ loaderData }: Route.ComponentProps) {
  const { preferredStore } = loaderData
  const [searchParams, setSearchParams] = useSearchParams()
  const initialInput = searchParams.get(convertQueryParam)?.trim() || undefined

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
            const next = nextConvertSearchParams(searchParams, value)
            if (next) setSearchParams(next, { preventScrollReset: true })
          }}
        />
      </Box>
    </DocumentPage>
  )
}
