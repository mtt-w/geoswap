import { AuthButton } from '@/components/auth'
import {
  ExtensionInstallButton,
  storeIcons
} from '@/components/landing/extensionInstallButton'
import {
  extensionStores,
  type ExtensionStore
} from '@/components/landing/extensionStore'
import { ColorModeButton, Logo } from '@/components/ui'
import { appEntryPath } from '@/lib/appEntry'
import { authClient } from '@/lib/authClient'
import {
  Box,
  Flex,
  HStack,
  Icon,
  IconButton,
  Link,
  Menu,
  Portal
} from '@chakra-ui/react'
import { LuAppWindow, LuLogIn, LuMenu } from 'react-icons/lu'
import { href, Link as RouterLink } from 'react-router'

// Rooted at / so they also work from the privacy policy and changelog pages,
// which share this nav.
const links = [
  { label: 'Converter', href: '/#converter' },
  { label: 'Formats', href: '/#formats' },
  { label: 'Use cases', href: '/#use-cases' },
  { label: 'Pricing', href: '/#pricing' }
]

// The pricing section only renders while auth is on.
const visibleLinks = (authEnabled: boolean) =>
  links.filter((link) => authEnabled || link.href !== '/#pricing')

type NavProps = {
  authEnabled: boolean
  preferredStore: ExtensionStore
}

// Its own component so the session is only fetched when auth is on: the
// hook requests /api/auth/get-session as soon as it mounts.
const NavMenuAuthItem = () => {
  const { data: session } = authClient.useSession()

  return (
    <Menu.Item asChild value='auth'>
      <RouterLink to={session ? appEntryPath : href('/login')}>
        <Icon>{session ? <LuAppWindow /> : <LuLogIn />}</Icon>
        {session ? 'Open app' : 'Sign in'}
      </RouterLink>
    </Menu.Item>
  )
}

// Below md the install and sign-in actions move into a menu.
const NavMenu = ({ authEnabled, preferredStore }: NavProps) => {
  const StoreIcon = storeIcons[preferredStore]

  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }}>
      <Menu.Trigger asChild>
        <IconButton
          borderColor='border'
          aria-label='Open menu'
          hideFrom='md'
          rounded='md'
          size='sm'
          variant='outline'
        >
          <LuMenu />
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minWidth='12rem' padding={1.5} rounded='lg'>
            <Menu.Item asChild value='install'>
              <a
                href={extensionStores[preferredStore].url}
                rel='noreferrer'
                target='_blank'
              >
                <Icon>
                  <StoreIcon />
                </Icon>
                Add to browser
              </a>
            </Menu.Item>
            {authEnabled ? <NavMenuAuthItem /> : null}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}

const LandingNav = ({ authEnabled, preferredStore }: NavProps) => (
  <Box
    as='header'
    position='sticky'
    zIndex='docked'
    top={0}
    background='bg.page/70'
    borderColor='border'
    borderBottomWidth={1}
    backdropFilter='blur(16px)'
  >
    <Flex
      as='nav'
      alignItems='center'
      justifyContent='space-between'
      gap={{ base: 2, md: 3, lg: 6 }}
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
        <Logo width='156px' height='auto' aria-hidden />
      </Link>
      <HStack gap={{ md: 4, lg: 7 }} hideBelow='md'>
        {visibleLinks(authEnabled).map(({ href, label }) => (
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
      <HStack gap={2}>
        <ColorModeButton
          borderColor='border'
          rounded='md'
          size='sm'
          variant='outline'
        />
        <HStack gap={2} hideBelow='md'>
          {authEnabled ? <AuthButton /> : null}
          <ExtensionInstallButton
            colorPalette='blue'
            layerStyle='raised'
            label='Add to browser'
            paddingX={3.5}
            rounded='md'
            showIcon={false}
            size='sm'
            store={preferredStore}
          />
        </HStack>
        <NavMenu authEnabled={authEnabled} preferredStore={preferredStore} />
      </HStack>
    </Flex>
  </Box>
)

export { LandingNav }
