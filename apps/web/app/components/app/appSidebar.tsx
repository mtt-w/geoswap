import { surfaceColor } from '@/components/landing/primitives'
import { Logo } from '@/components/ui'
import type { AppUser } from '@/lib/appUser.server'
import {
  Flex,
  Icon,
  Link,
  Portal,
  Span,
  Stack,
  Tooltip
} from '@chakra-ui/react'
import { NavLink, Link as RouterLink } from 'react-router'

import { AccountMenu } from './accountMenu'
import { ComingSoonBadge } from './comingSoonBadge'
import {
  appDestinations,
  destinationTag,
  destinationTooltip
} from './destinations'
import { PlanBadge } from './planBadge'
import {
  byCollapse,
  expandedSidebarWidth,
  isCollapsedNow,
  useIsXl,
  type SidebarCollapse
} from './useSidebarState'

export const sidebarWidth = expandedSidebarWidth

interface SidebarContentProps {
  // Icon-only rail: labels and tags move into tooltips. 'belowXl' is the
  // rail below xl and the full sidebar from xl, decided in CSS.
  collapsed?: SidebarCollapse
  // Called when a link is followed, so the mobile drawer can close.
  onNavigate?: () => void
  portalled?: boolean
  user?: AppUser
}

// Logo, destinations, and the account block. Rendered inside the fixed
// desktop sidebar and the mobile drawer, which provide the column layout.
export const SidebarContent = ({
  collapsed = false,
  onNavigate,
  portalled,
  user
}: SidebarContentProps) => {
  const isXl = useIsXl()
  // Only for behaviour that is not painted: tooltips and ARIA labels.
  const collapsedNow = isCollapsedNow(collapsed, isXl)
  // Expanded-only content: absent when collapsed, hidden below xl in CSS.
  const expandedOnly = collapsed === 'belowXl' ? ('xl' as const) : undefined

  return (
    <>
      <Link
        alignItems='center'
        justifyContent={byCollapse(collapsed, 'center', 'flex-start')}
        flexShrink={0}
        height='14'
        color='fg'
        borderBottom='1px solid {colors.border}'
        asChild
        paddingX={byCollapse(collapsed, 0, 5)}
      >
        <RouterLink aria-label='GeoSwap home' onClick={onNavigate} to='/'>
          {collapsed === false ? null : (
            <Logo
              height='18px'
              width='auto'
              hideFrom={expandedOnly}
              variant='mark'
            />
          )}
          {collapsed === true ? null : (
            <Logo
              height='22px'
              width='auto'
              marginTop={1}
              hideBelow={expandedOnly}
            />
          )}
        </RouterLink>
      </Link>
      <Stack
        as='nav'
        flex={1}
        gap={0.5}
        padding={3}
        borderBottom='1px solid {colors.border}'
        aria-label='GeoSwap app'
      >
        {appDestinations.map((destination) => {
          const tag = destinationTag(destination, user?.tier)

          return (
            <Tooltip.Root
              key={destination.to}
              disabled={!collapsedNow}
              positioning={{ placement: 'right' }}
            >
              <Tooltip.Trigger asChild>
                <Link
                  alignItems='center'
                  justifyContent={byCollapse(collapsed, 'center', 'flex-start')}
                  gap={3}
                  height='9'
                  color='fg.muted'
                  fontSize='sm'
                  fontWeight='medium'
                  _hover={{ color: 'fg', background: 'bg.muted' }}
                  whiteSpace='nowrap'
                  _currentPage={{ color: 'blue.fg', background: 'blue.subtle' }}
                  aria-label={collapsedNow ? destination.label : undefined}
                  asChild
                  paddingX={3}
                  rounded='md'
                >
                  <NavLink onClick={onNavigate} to={destination.to}>
                    <Icon boxSize={4}>
                      <destination.icon />
                    </Icon>
                    {collapsed === true ? null : expandedOnly ? (
                      <Span hideBelow={expandedOnly}>{destination.label}</Span>
                    ) : (
                      destination.label
                    )}
                    {collapsed !== true && tag === 'comingSoon' ? (
                      <ComingSoonBadge
                        marginStart='auto'
                        hideBelow={expandedOnly}
                        size='xs'
                      />
                    ) : null}
                    {collapsed !== true && tag === 'pro' ? (
                      <PlanBadge
                        marginStart='auto'
                        hideBelow={expandedOnly}
                        size='xs'
                        tier='pro'
                      />
                    ) : null}
                  </NavLink>
                </Link>
              </Tooltip.Trigger>
              <Portal>
                <Tooltip.Positioner>
                  <Tooltip.Content>
                    {destinationTooltip(destination, user?.tier)}
                  </Tooltip.Content>
                </Tooltip.Positioner>
              </Portal>
            </Tooltip.Root>
          )
        })}
      </Stack>
      {user ? (
        <AccountMenu
          collapsed={collapsed}
          onNavigate={onNavigate}
          portalled={portalled}
          user={user}
        />
      ) : null}
    </>
  )
}

// Fixed full-height sidebar from lg up (an icon rail when collapsed); below
// lg it lives in a drawer. Its width follows the shell's
// --app-sidebar-width variable.
export const AppSidebar = ({
  collapsed,
  user
}: {
  collapsed: SidebarCollapse
  user?: AppUser
}) => (
  <Flex
    as='aside'
    position='fixed'
    zIndex='docked'
    left={0}
    flexDirection='column'
    overflow='hidden'
    width='var(--app-sidebar-width)'
    background={surfaceColor}
    borderRight='1px solid {colors.border}'
    hideBelow='lg'
    insetY={0}
    transitionDuration='moderate'
    transitionProperty='width'
    transitionTimingFunction='default'
  >
    <SidebarContent collapsed={collapsed} user={user} />
  </Flex>
)
