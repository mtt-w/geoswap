import { DitherBackdrop } from '@/components/landing/ditherBackdrop'
import { ExtensionInstallButton } from '@/components/landing/extensionInstallButton'
import type { ExtensionStore } from '@/components/landing/extensionStore'
import { HeroConverter } from '@/components/landing/heroConverter'
import { OpenSourceLinks } from '@/components/landing/openSourceLinks'
import { Box, Button, Flex, Heading, Text } from '@chakra-ui/react'

const Hero = ({ preferredStore }: { preferredStore: ExtensionStore }) => (
  <Box as='section' position='relative' id='top'>
    {/* The footer's dither, flipped: densest under the nav and fading out
        above the trust strip's hairline. The 72px dark band matches the
        footer's at its top edge, though the hero is much taller. */}
    <DitherBackdrop densest='top' edgeGap={72} />
    <Box
      position='relative'
      maxWidth='1280px'
      paddingTop={{ base: 10, md: '72px' }}
      paddingBottom={{ base: '56px', md: '96px' }}
      marginX='auto'
      paddingX={6}
    >
      <Flex
        alignItems='flex-start'
        justifyContent='space-between'
        flexWrap='wrap'
        gap={{ base: 5, md: 8 }}
        paddingBottom={{ base: 7, md: 10 }}
      >
        <Heading
          as='h1'
          flex='1 1 560px'
          maxWidth='720px'
          fontSize={{ base: '34px', sm: '44px', md: '56px' }}
          fontWeight='semibold'
          lineHeight='1.04'
          letterSpacing='-0.035em'
        >
          Enter coordinates.
          <br />
          Convert to 16 formats.
        </Heading>
        <Flex
          flexDirection='column'
          flex='1 1 360px'
          gap={{ base: 4, md: 5 }}
          maxWidth='440px'
        >
          <Text
            color='fg.muted'
            fontSize={{ base: 'md', md: '17px' }}
            lineHeight='1.55'
          >
            A smarter coordinate converter for maps, GIS and location workflows.
            Paste coordinates however you have them. GeoSwap detects the format
            and converts between systems.
          </Text>
          <Flex flexWrap='wrap' gap={2}>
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
            <Button
              fontSize={{ base: 'sm', sm: 'md' }}
              borderColor='border'
              asChild
              paddingX={{ base: 3.5, sm: 5 }}
              rounded='md'
              size='lg'
              variant='outline'
            >
              <a href='/convert'>Try the converter</a>
            </Button>
          </Flex>
          <Text color='fg.muted' fontSize='sm'>
            Open source on <OpenSourceLinks />.
          </Text>
        </Flex>
      </Flex>
      <HeroConverter />
    </Box>
  </Box>
)

export { Hero }
