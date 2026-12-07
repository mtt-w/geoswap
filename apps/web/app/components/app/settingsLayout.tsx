import type { ReactNode } from 'react'
import type { AppUser } from '@/lib/appUser.server'
import { Box, Flex, Icon, Link, Stack, Text } from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuSlidersHorizontal, LuUserRound } from 'react-icons/lu'
import { href, NavLink } from 'react-router'

import { AppShell } from './appShell'

const settingsPages: Array<{ icon: IconType; label: string; to: string }> = [
  { icon: LuUserRound, label: 'Account', to: href('/app/account') },
  {
    icon: LuSlidersHorizontal,
    label: 'Preferences',
    to: href('/app/preferences')
  }
]

// The settings pages' own menu, as in Linear's settings: a column down the
// panel's side from lg, scrolling on its own, and a row of links across the
// top below it.
const SettingsNav = () => (
  <Box
    as='nav'
    flexShrink={0}
    overflowY={{ lg: 'auto' }}
    width={{ lg: '220px' }}
    borderColor='border'
    borderRightWidth={{ lg: 1 }}
    borderBottomWidth={{ base: 1, lg: 0 }}
    aria-label='Settings'
    paddingX={{ base: 4, md: 5, lg: 3 }}
    paddingY={{ base: 2, lg: 4 }}
  >
    <Text
      color='fg.subtle'
      fontSize='xs'
      fontWeight='medium'
      hideBelow='lg'
      paddingX={2.5}
      paddingY={1}
    >
      Settings
    </Text>
    <Flex flexDirection={{ base: 'row', lg: 'column' }} gap={1}>
      {settingsPages.map((page) => (
        <Link
          key={page.to}
          alignItems='center'
          gap={2.5}
          height='8'
          color='fg.muted'
          fontSize='13px'
          fontWeight='medium'
          _hover={{
            color: 'fg',
            textDecoration: 'none',
            background: 'bg.subtle'
          }}
          _currentPage={{
            color: 'fg',
            background: { base: 'bg.muted', _dark: 'gray.800' },
            _hover: { background: { base: 'bg.muted', _dark: 'gray.800' } }
          }}
          asChild
          focusVisibleRing='inside'
          paddingX={2.5}
          rounded='md'
        >
          <NavLink to={page.to}>
            <Icon boxSize={4}>
              <page.icon />
            </Icon>
            {page.label}
          </NavLink>
        </Link>
      ))}
    </Flex>
  </Box>
)

interface SettingsLayoutProps {
  // Page actions for the header bar, such as a reset.
  actions?: ReactNode
  children: ReactNode
  description: string
  title: string
  user: AppUser
}

// A settings page: the settings menu beside a capped column of sections.
// From lg the two scroll apart, so the menu stays put.
export const SettingsLayout = ({
  actions,
  children,
  description,
  title,
  user
}: SettingsLayoutProps) => (
  <AppShell
    actions={actions}
    description={description}
    fill
    title={title}
    user={user}
  >
    <Flex
      flexDirection={{ base: 'column', lg: 'row' }}
      flex={1}
      overflow={{ lg: 'hidden' }}
    >
      <SettingsNav />
      {/* The scroll area spans the panel, so its scrollbar sits at the
          panel's edge rather than the column's. */}
      <Box flex={1} overflowY={{ lg: 'auto' }}>
        <Stack
          gap={{ base: 5, md: 6 }}
          maxWidth='3xl'
          paddingTop={{ base: 5, md: 6 }}
          paddingBottom={{ base: 10, md: 12 }}
          marginX='auto'
          paddingX={{ base: 4, md: 6, lg: 8 }}
        >
          {children}
        </Stack>
      </Box>
    </Flex>
  </AppShell>
)
