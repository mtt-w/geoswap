import { AuthButton } from '@/components/auth'
import { ExtensionInstallButton } from '@/components/landing/extensionInstallButton'
import type { ExtensionStore } from '@/components/landing/extensionStore'
import { primaryButtonStyle } from '@/components/landing/primitives'
import { ColorModeButton, Logo } from '@/components/ui'
import { Box, Flex, HStack, Link } from '@chakra-ui/react'

const links = [
  { label: 'Converter', href: '#converter' },
  { label: 'Formats', href: '#formats' },
  { label: 'Use cases', href: '#use-cases' },
  { label: 'Pricing', href: '#pricing' }
]

const LandingNav = ({
  authEnabled,
  preferredStore
}: {
  authEnabled: boolean
  preferredStore: ExtensionStore
}) => (
  <Box
    as='header'
    position='sticky'
    zIndex='docked'
    top={0}
    background={{ base: 'bg/90', _dark: 'gray.950/90' }}
    borderColor='border'
    borderBottomWidth={1}
    backdropFilter='blur(16px)'
  >
    <Flex
      as='nav'
      alignItems='center'
      justifyContent='space-between'
      gap={{ base: 1.5, md: 3, lg: 6 }}
      maxWidth='1280px'
      height='64px'
      aria-label='Main'
      marginX='auto'
      paddingX={6}
    >
      <Link
        flexShrink={0}
        display='flex'
        color='fg'
        aria-label='GeoSwap home'
        href='/'
      >
        <Logo width='156px' height='auto' aria-hidden hideBelow='sm' />
        <Logo boxSize={6} aria-hidden hideFrom='sm' variant='mark' />
      </Link>
      <HStack gap={{ md: 4, lg: 7 }} hideBelow='md'>
        {links.map(({ href, label }) => (
          <Link
            key={href}
            color='fg.muted'
            fontSize='sm'
            _hover={{ color: 'fg', textDecoration: 'none' }}
            whiteSpace='nowrap'
            href={href}
          >
            {label}
          </Link>
        ))}
      </HStack>
      <HStack gap={{ base: 1, sm: 2 }}>
        <ColorModeButton
          borderColor='border'
          rounded='md'
          size='sm'
          variant='outline'
        />
        {authEnabled ? <AuthButton /> : null}
        <ExtensionInstallButton
          colorPalette='blue'
          css={primaryButtonStyle}
          label='Add to browser'
          paddingX={{ base: 2, sm: 3.5 }}
          rounded='md'
          showIcon={false}
          size='sm'
          store={preferredStore}
        />
      </HStack>
    </Flex>
  </Box>
)

export { LandingNav }
