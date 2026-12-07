import { lazy, Suspense } from 'react'
import { Logo, useColorMode } from '@/components/ui'
import {
  Box,
  Button,
  ClientOnly,
  Flex,
  Heading,
  Link,
  Text
} from '@chakra-ui/react'
import { MapAttributionInfoTip } from '@geoswap/ui'

// maplibre touches browser APIs, so the map is lazy-loaded client-side.
const NullIslandMap = lazy(() => import('./nullIslandMap'))

// The 404 page: a map pinned on Null Island (0, 0), where lost coordinates
// end up.
const NotFoundPage = () => {
  const { colorMode } = useColorMode()

  return (
    <Box
      as='main'
      position='relative'
      flex={1}
      overflow='hidden'
      minHeight='100svh'
      background='bg.sunken'
    >
      <title>Page not found | GeoSwap</title>
      <ClientOnly>
        <Suspense>
          <NullIslandMap key={colorMode} colorMode={colorMode} />
        </Suspense>
      </ClientOnly>
      <Link
        position='absolute'
        zIndex={1}
        top={5}
        left={6}
        display='flex'
        color='fg'
        aria-label='GeoSwap home'
        href='/'
      >
        <Logo width='156px' height='auto' aria-hidden />
      </Link>
      <Flex
        position='absolute'
        zIndex={1}
        top={{ md: 0 }}
        right={{ base: 4, md: 'auto' }}
        bottom={{ base: 6, md: 0 }}
        left={{ base: 4, md: 12 }}
        flexDirection='column'
        gap={4}
        maxWidth={{ md: '440px' }}
        height='fit-content'
        padding={{ base: 6, md: 8 }}
        background='bg.surface/90'
        border='1px solid'
        borderColor='border'
        boxShadow='lg'
        backdropFilter='blur(6px)'
        marginY={{ md: 'auto' }}
        rounded='xl'
      >
        <Text
          color='blue.fg'
          fontFamily='mono'
          fontSize='xs'
          fontWeight='medium'
          letterSpacing='0.14em'
          textTransform='uppercase'
        >
          404 · 0.0000° N, 0.0000° E
        </Text>
        <Heading
          as='h1'
          fontSize={{ base: '26px', md: '34px' }}
          fontWeight='semibold'
          lineHeight='1.15'
          letterSpacing='-0.03em'
        >
          You seem to have gotten lost.
        </Heading>
        <Text color='fg.muted' lineHeight='1.55'>
          There’s no page here, just ocean. Welcome to Null Island, where
          coordinates wash up when something goes missing.
        </Text>
        <Flex flexWrap='wrap' gap={3} marginTop={2}>
          <Button layerStyle='raised' asChild colorPalette='blue' rounded='md'>
            <a href='/'>Take me home</a>
          </Button>
          <Button borderColor='border' asChild rounded='md' variant='outline'>
            <a href='/convert'>Find real coordinates</a>
          </Button>
        </Flex>
      </Flex>
      <MapAttributionInfoTip />
    </Box>
  )
}

export { NotFoundPage }
