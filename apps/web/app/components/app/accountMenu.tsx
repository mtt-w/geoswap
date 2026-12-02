import type { AppUser } from '@/lib/appUser.server'
import {
  Avatar,
  Button,
  Icon,
  Menu,
  Portal,
  Stack,
  Text
} from '@chakra-ui/react'
import { LuLogOut, LuSlidersHorizontal, LuUserRound } from 'react-icons/lu'
import { href, Link } from 'react-router'

import { chromeHoverColor } from './appColors'
import { PlanBadge } from './planBadge'
import {
  byCollapse,
  isCollapsedNow,
  useIsXl,
  type SidebarCollapse
} from './useSidebarState'
import { useSignOut } from './useSignOut'

interface AccountMenuProps {
  // Avatar only, for the collapsed sidebar rail ('belowXl': below xl only).
  collapsed?: SidebarCollapse
  onNavigate?: () => void
  // Inside the mobile drawer the menu must render in place to stay above it.
  portalled?: boolean
  user: AppUser
}

// Sidebar account block: avatar, name, email, and plan. Opens a menu with
// account settings and sign-out.
export const AccountMenu = ({
  collapsed = false,
  onNavigate,
  portalled = true,
  user
}: AccountMenuProps) => {
  const { isSigningOut, signOut } = useSignOut()
  const isXl = useIsXl()
  const expandedOnly = collapsed === 'belowXl' ? ('xl' as const) : undefined

  return (
    <Menu.Root
      positioning={
        isCollapsedNow(collapsed, isXl)
          ? { placement: 'right-end' }
          : { placement: 'top', sameWidth: true }
      }
    >
      <Menu.Trigger asChild>
        <Button
          justifyContent={byCollapse(collapsed, 'center', 'flex-start')}
          gap={2}
          width={byCollapse(collapsed, '9', 'auto')}
          height={byCollapse(collapsed, '9', 'auto')}
          margin={byCollapse(collapsed, 2.5, 2)}
          textAlign='left'
          _hover={{ background: chromeHoverColor }}
          aria-label='Account menu'
          loading={isSigningOut}
          paddingX={byCollapse(collapsed, 0, 2)}
          paddingY={1.5}
          rounded='md'
          variant='ghost'
        >
          <Avatar.Root colorPalette='blue' size='xs' variant='subtle'>
            <Avatar.Fallback name={user.name} />
          </Avatar.Root>
          {collapsed === true ? null : (
            <>
              <Stack gap={0} width='120px' hideBelow={expandedOnly}>
                <Text fontSize='13px' fontWeight='medium' truncate>
                  {user.name}
                </Text>
                <Text
                  color='fg.muted'
                  fontSize='xs'
                  fontWeight='normal'
                  truncate
                >
                  {user.email}
                </Text>
              </Stack>
              <PlanBadge
                marginStart='auto'
                hideBelow={expandedOnly}
                size='xs'
                tier={user.tier}
              />
            </>
          )}
        </Button>
      </Menu.Trigger>
      <Portal disabled={!portalled}>
        <Menu.Positioner>
          <Menu.Content padding={1.5} rounded='xl'>
            <Menu.Item asChild onSelect={onNavigate} value='account'>
              <Link to={href('/account')}>
                <Icon>
                  <LuUserRound />
                </Icon>
                Account settings
              </Link>
            </Menu.Item>
            <Menu.Item asChild onSelect={onNavigate} value='preferences'>
              <Link to={href('/preferences')}>
                <Icon>
                  <LuSlidersHorizontal />
                </Icon>
                Preferences
              </Link>
            </Menu.Item>
            <Menu.Item
              disabled={isSigningOut}
              onSelect={signOut}
              value='sign-out'
            >
              <Icon>
                <LuLogOut />
              </Icon>
              Sign out
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}
