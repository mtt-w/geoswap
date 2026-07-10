import { AuthButton } from '@/components/auth'
import { ColorModeButton, Logo } from '@/components/ui'
import { Button, Flex, HStack, Icon, Link, Spacer } from '@chakra-ui/react'
import { LuChrome } from 'react-icons/lu'

const links = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' }
]

// Floating, centered pill navbar.
const LandingNav = ({ authEnabled }: { authEnabled: boolean }) => (
  <Flex
    position='sticky'
    zIndex={'docked'}
    top={0}
    justifyContent='center'
    paddingTop={4}
    paddingX={5}
  >
    <Flex
      as='nav'
      alignItems='center'
      gap={2.5}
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
        <Logo height='24px' width='auto' />
      </Link>
      <HStack gap={5} marginLeft={2} hideBelow='lg'>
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
      <ColorModeButton rounded='md' />
      {authEnabled ? <AuthButton /> : null}
      <Button asChild hideBelow='md' rounded='md' size='sm' variant='outline'>
        <a href='#cta'>
          <Icon>
            <LuChrome />
          </Icon>{' '}
          Install
        </a>
      </Button>
      <Button asChild colorPalette='gray' rounded='md' size='sm'>
        <a href='#try'>Try GeoSwap</a>
      </Button>
    </Flex>
  </Flex>
)

export { LandingNav }
