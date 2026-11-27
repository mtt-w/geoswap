import { AuthButton } from '@/components/auth'
import { ColorModeButton, Logo } from '@/components/ui'
import { Flex, HStack, Link, Spacer } from '@chakra-ui/react'

import { ExtensionInstallButton } from './extensionInstallButton'
import type { ExtensionStore } from './extensionStore'

const links = [
  { label: 'Try Geoswap', href: '#try' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' }
]

// Floating, centered pill navbar.
const LandingNav = ({
  authEnabled,
  preferredStore
}: {
  authEnabled: boolean
  preferredStore: ExtensionStore
}) => (
  <Flex
    position='sticky'
    zIndex='docked'
    top={0}
    alignItems='center'
    justifyContent='center'
    flexDirection='column'
    margin='auto'
    paddingTop={4}
    paddingX={5}
  >
    <Flex
      as='nav'
      alignItems='center'
      gap={2}
      width='full'
      maxWidth='1080px'
      height='60px'
      paddingRight={3}
      paddingLeft={5}
      background={{ base: 'white/80', _dark: 'gray.900/75' }}
      border='1px solid'
      borderColor='border'
      pointerEvents='auto'
      backdropFilter='blur(16px) saturate(160%)'
      rounded='xl'
    >
      <Link display='flex' color='fg' aria-label='GeoSwap home' href='/'>
        <Logo
          height={{ base: '18px', sm: '22px' }}
          width='auto'
          marginTop={1}
        />
      </Link>

      <HStack gap={3} marginLeft={2} hideBelow='lg'>
        {links.map((link) => (
          <Link
            key={link.href}
            color='fg.muted'
            fontSize='sm'
            fontWeight='medium'
            _hover={{ color: 'fg', textDecoration: 'none' }}
            href={link.href}
          >
            {link.label}
          </Link>
        ))}
      </HStack>
      <Spacer />
      <ExtensionInstallButton
        hideBelow='md'
        label='Install Extension'
        store={preferredStore}
        size='xs'
        variant='outline'
      />
      {authEnabled ? <AuthButton /> : null}
      <ColorModeButton size='xs' />
    </Flex>
  </Flex>
)

export { LandingNav }
