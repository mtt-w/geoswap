import { ColorModeButton, Logo } from '@/components/ui'
import { Button, Flex, HStack, Icon, Link, Spacer } from '@chakra-ui/react'
import { LuChrome } from 'react-icons/lu'

const links = [
  { label: 'Features', href: '#features' },
  { label: 'Formats', href: '#formats' },
  { label: 'Use cases', href: '#usecases' },
  { label: 'Pricing', href: '#pricing' }
]

// Floating, centered pill navbar.
const LandingNav = () => (
  <Flex
    position='sticky'
    top={0}
    zIndex={50}
    justifyContent='center'
    paddingTop={4}
    paddingX={5}
    pointerEvents='none'
  >
    <Flex
      as='nav'
      pointerEvents='auto'
      width='full'
      maxWidth='1080px'
      alignItems='center'
      gap={2.5}
      height='60px'
      paddingLeft={5}
      paddingRight={3}
      background={{ base: 'white/80', _dark: 'gray.900/75' }}
      backdropFilter='blur(16px) saturate(160%)'
      border='1px solid'
      borderColor='border'
      rounded='xl'
      boxShadow='lg'
    >
      <Link href='#top' aria-label='GeoSwap home' display='flex' color='fg'>
        <Logo height='24px' width='auto' />
      </Link>
      <HStack gap={5} marginLeft={2} hideBelow='lg'>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            fontSize='sm'
            fontWeight='medium'
            color='fg.muted'
            _hover={{ color: 'fg', textDecoration: 'none' }}
          >
            {link.label}
          </Link>
        ))}
      </HStack>
      <Spacer />
      <ColorModeButton rounded='md' />
      <Button asChild variant='outline' size='sm' rounded='md' hideBelow='md'>
        <a href='#cta'>
          <Icon>
            <LuChrome />
          </Icon>{' '}
          Install
        </a>
      </Button>
      <Button asChild colorPalette='gray' size='sm' rounded='md'>
        <a href='#try'>Try GeoSwap</a>
      </Button>
    </Flex>
  </Flex>
)

export { LandingNav }
