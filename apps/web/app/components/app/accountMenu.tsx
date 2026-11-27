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
import { LuLogOut, LuUserRound } from 'react-icons/lu'
import { Link } from 'react-router'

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
          gap={2.5}
          height='auto'
          margin={3}
          textAlign='left'
          aria-label='Account menu'
          loading={isSigningOut}
          paddingX={byCollapse(collapsed, 0, 2)}
          paddingY={2}
          rounded='lg'
          variant='ghost'
        >
          <Avatar.Root colorPalette='blue' size='sm' variant='subtle'>
            <Avatar.Fallback name={user.name} />
          </Avatar.Root>
          {collapsed === true ? null : (
            <>
              <Stack gap={0} width='116px' hideBelow={expandedOnly}>
                <Text fontSize='sm' fontWeight='semibold' truncate>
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
              <Link to='/account'>
                <Icon>
                  <LuUserRound />
                </Icon>
                Account settings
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
