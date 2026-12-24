import type { MouseEvent } from 'react'
import { openSource } from '@/components/landing/data'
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
import { FaGithub, FaNpm } from 'react-icons/fa6'
import { LuFileSpreadsheet, LuHash, LuMenu, LuRepeat } from 'react-icons/lu'
import { href, NavLink, Link as RouterLink, useLocation } from 'react-router'

type NavProps = {
  preferredStore: ExtensionStore
}

// Smooth-scrolls to #formats when already on the homepage without a reload.
const scrollToFormats = (pathname: string) => (event: MouseEvent) => {
  if (pathname !== '/') return
  event.preventDefault()
  document.getElementById('formats')?.scrollIntoView({ behavior: 'smooth' })
  window.history.replaceState(null, '', '/#formats')
}

// Below md the navigation links and install action move into a menu.
const NavMenu = ({ preferredStore }: NavProps) => {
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
            <Menu.Item asChild value='github'>
              <a href={openSource.githubUrl} rel='noreferrer' target='_blank'>
                <Icon>
                  <FaGithub />
                </Icon>
                GitHub
              </a>
            </Menu.Item>
            <Menu.Item asChild value='npm'>
              <a href={openSource.npmUrl} rel='noreferrer' target='_blank'>
                <Icon>
                  <FaNpm />
                </Icon>
                npm
              </a>
            </Menu.Item>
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

const LandingNav = ({ preferredStore }: NavProps) => {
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
            <IconButton
              borderColor='border'
              aria-label='GeoSwap on GitHub'
              asChild
              rounded='md'
              size='sm'
              variant='outline'
            >
              <a href={openSource.githubUrl} rel='noreferrer' target='_blank'>
                <FaGithub />
              </a>
            </IconButton>
            <IconButton
              borderColor='border'
              // The wordmark is unreadable at the default icon size.
              _icon={{ boxSize: 6 }}
              aria-label='GeoSwap on npm'
              asChild
              rounded='md'
              size='sm'
              variant='outline'
            >
              <a href={openSource.npmUrl} rel='noreferrer' target='_blank'>
                <FaNpm />
              </a>
            </IconButton>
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
          <NavMenu preferredStore={preferredStore} />
        </HStack>
      </Flex>
    </Box>
  )
}

export { LandingNav }
