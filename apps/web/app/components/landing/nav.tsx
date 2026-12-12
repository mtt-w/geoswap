import type { MouseEvent } from 'react'
import { AuthButton } from '@/components/auth'
import {
  ExtensionInstallButton,
  storeIcons
} from '@/components/landing/extensionInstallButton'
import {
  extensionStores,
  type ExtensionStore
} from '@/components/landing/extensionStore'
import { PreferencesOverlay } from '@/components/preferences'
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
import {
  LuAppWindow,
  LuFileSpreadsheet,
  LuHash,
  LuLogIn,
  LuMenu,
  LuRepeat
} from 'react-icons/lu'
import { href, NavLink, Link as RouterLink, useLocation } from 'react-router'

type NavProps = {
  authEnabled: boolean
  preferredStore: ExtensionStore
}

// Smooth-scrolls to #formats when already on the homepage without a reload.
const scrollToFormats = (pathname: string) => (event: MouseEvent) => {
  if (pathname !== '/') return
  event.preventDefault()
  document.getElementById('formats')?.scrollIntoView({ behavior: 'smooth' })
  window.history.replaceState(null, '', '/#formats')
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

// Below md the navigation links and install/sign-in actions move into a menu.
const NavMenu = ({ authEnabled, preferredStore }: NavProps) => {
  const { pathname } = useLocation()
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
            <Menu.Item asChild value='formats'>
              <RouterLink onClick={scrollToFormats(pathname)} to='/#formats'>
                <Icon>
                  <LuHash />
                </Icon>
                Formats
              </RouterLink>
            </Menu.Item>
            <Menu.Item asChild value='convert'>
              <RouterLink to={href('/convert')}>
                <Icon>
                  <LuRepeat />
                </Icon>
                Converter
              </RouterLink>
            </Menu.Item>
            <Menu.Item asChild value='bulk'>
              <RouterLink to={href('/bulk')}>
                <Icon>
                  <LuFileSpreadsheet />
                </Icon>
                Bulk
              </RouterLink>
            </Menu.Item>
            <Menu.Separator />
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

const navLinkStyle = {
  color: 'fg.muted',
  fontSize: 'sm',
  _hover: { color: 'fg', textDecoration: 'none' },
  _currentPage: { color: 'fg', fontWeight: 'medium' },
  whiteSpace: 'nowrap'
} as const

const LandingNav = ({ authEnabled, preferredStore }: NavProps) => {
  const { pathname } = useLocation()

  return (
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
          asChild
        >
          <RouterLink to={href('/')}>
            <Logo width='156px' height='auto' aria-hidden />
          </RouterLink>
        </Link>
        <HStack gap={{ md: 5, lg: 7 }} hideBelow='md'>
          <Link {...navLinkStyle} asChild>
            <RouterLink onClick={scrollToFormats(pathname)} to='/#formats'>
              Formats
            </RouterLink>
          </Link>
          <Link {...navLinkStyle} asChild>
            <NavLink to={href('/convert')}>Converter</NavLink>
          </Link>
          <Link {...navLinkStyle} asChild>
            <NavLink to={href('/bulk')}>Bulk</NavLink>
          </Link>
        </HStack>
        <HStack gap={2}>
          <PreferencesOverlay />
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
}

export { LandingNav }
