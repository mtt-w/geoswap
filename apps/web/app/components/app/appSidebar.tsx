import type { ReactNode } from 'react'
import { storeIcons } from '@/components/landing/extensionInstallButton'
import { extensionStores } from '@/components/landing/extensionStore'
import { Logo } from '@/components/ui'
import type { AppUser } from '@/lib/appUser.server'
import {
  Flex,
  Icon,
  Link,
  Portal,
  Span,
  Stack,
  Text,
  Tooltip
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuArrowUpRight } from 'react-icons/lu'
import { href, NavLink, Link as RouterLink } from 'react-router'

import { AccountMenu } from './accountMenu'
import { chromeHoverColor, panelColor } from './appColors'
import { ComingSoonBadge } from './comingSoonBadge'
import {
  appDestinationGroups,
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

// The row the logo shares with the top bar, so the two line up.
export const chromeRowHeight = '12'

interface NavItemProps {
  collapsed: SidebarCollapse
  collapsedNow: boolean
  icon: IconType
  label: string
  onNavigate?: () => void
  // An in-app path, or an external URL that opens in a new tab.
  to: string
  tooltip: string
  // A tag or icon after the label, hidden when collapsed.
  trailing?: ReactNode
}

// One sidebar row: a 32px row when expanded, a 36px square icon button in
// the collapsed rail, with the label moving into a tooltip.
const NavItem = ({
  collapsed,
  collapsedNow,
  icon: ItemIcon,
  label,
  onNavigate,
  to,
  tooltip,
  trailing
}: NavItemProps) => {
  // Expanded-only content: absent when collapsed, hidden below xl in CSS.
  const expandedOnly = collapsed === 'belowXl' ? ('xl' as const) : undefined
  const external = to.startsWith('https://')
  const content = (
    <>
      <Icon boxSize={4}>
        <ItemIcon />
      </Icon>
      {collapsed === true ? null : (
        <Span hideBelow={expandedOnly}>{label}</Span>
      )}
      {collapsed === true || !trailing ? null : (
        <Flex marginStart='auto' hideBelow={expandedOnly}>
          {trailing}
        </Flex>
      )}
    </>
  )

  return (
    <Tooltip.Root disabled={!collapsedNow} positioning={{ placement: 'right' }}>
      <Tooltip.Trigger asChild>
        <Link
          alignItems='center'
          justifyContent={byCollapse(collapsed, 'center', 'flex-start')}
          flexShrink={0}
          gap={2.5}
          width={byCollapse(collapsed, '9', 'full')}
          height={byCollapse(collapsed, '9', '8')}
          color='fg.muted'
          fontSize='13px'
          fontWeight='medium'
          borderWidth={1}
          borderColor='transparent'
          _hover={{
            color: 'fg',
            textDecoration: 'none',
            background: chromeHoverColor
          }}
          whiteSpace='nowrap'
          _currentPage={{
            color: 'fg',
            background: panelColor,
            borderColor: 'border',
            boxShadow: 'xs'
          }}
          aria-label={collapsedNow ? label : undefined}
          asChild
          focusVisibleRing='inside'
          paddingX={byCollapse(collapsed, 0, 2.5)}
          rounded='md'
        >
          {external ? (
            <a href={to} onClick={onNavigate} rel='noreferrer' target='_blank'>
              {content}
            </a>
          ) : (
            <NavLink onClick={onNavigate} to={to}>
              {content}
            </NavLink>
          )}
        </Link>
      </Tooltip.Trigger>
      <Portal>
        <Tooltip.Positioner>
          <Tooltip.Content>{tooltip}</Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  )
}

interface SidebarContentProps {
  // Icon-only rail: labels and tags move into tooltips. 'belowXl' is the
  // rail below xl and the full sidebar from xl, decided in CSS.
  collapsed?: SidebarCollapse
  // Called when a link is followed, so the mobile drawer can close.
  onNavigate?: () => void
  portalled?: boolean
  user?: AppUser
}

// Logo, grouped destinations, the extension install link, and the account
// block, drawn straight onto the app chrome. Rendered inside the desktop
// sidebar and the mobile drawer, which provide the column layout.
export const SidebarContent = ({
  collapsed = false,
  onNavigate,
  portalled,
  user
}: SidebarContentProps) => {
  const isXl = useIsXl()
  // Only for behaviour that is not painted: tooltips and ARIA labels.
  const collapsedNow = isCollapsedNow(collapsed, isXl)
  const expandedOnly = collapsed === 'belowXl' ? ('xl' as const) : undefined
  const store = extensionStores[user?.extensionStore ?? 'chrome']
  const installLabel = `Install for ${store.browserName}`
  const item = { collapsed, collapsedNow, onNavigate }

  return (
    <>
      {/* No focus ring on the logo: keyboard focus gets the hover tint
          instead, so a restored or programmatic focus never rings it. */}
      <Link
        alignItems='center'
        justifyContent={byCollapse(collapsed, 'center', 'flex-start')}
        flexShrink={0}
        height={chromeRowHeight}
        color='fg'
        _focusVisible={{ outline: 'none', background: chromeHoverColor }}
        outline='none'
        asChild
        paddingX={byCollapse(collapsed, 0, 4)}
      >
        <RouterLink
          aria-label='GeoSwap home'
          onClick={onNavigate}
          to={href('/')}
        >
          {collapsed === false ? null : (
            <Logo
              height='16px'
              width='auto'
              hideFrom={expandedOnly}
              variant='mark'
            />
          )}
          {collapsed === true ? null : (
            <Logo
              height='18px'
              width='auto'
              marginTop={1}
              hideBelow={expandedOnly}
            />
          )}
        </RouterLink>
      </Link>
      {/* Collapsed, every square sits 4px apart; expanded, the section labels
          and wider gaps group the rows. */}
      <Stack
        as='nav'
        flex={1}
        gap={byCollapse(collapsed, 1, 4)}
        overflowY='auto'
        paddingTop={2}
        paddingBottom={2}
        aria-label='GeoSwap app'
        paddingX={byCollapse(collapsed, 2.5, 2)}
      >
        {appDestinationGroups.map((group) => (
          <Stack
            key={group}
            gap={byCollapse<number | string>(collapsed, 1, '1px')}
          >
            {collapsed === true ? null : (
              <Text
                color='fg.subtle'
                fontSize='xs'
                fontWeight='medium'
                hideBelow={expandedOnly}
                paddingX={2.5}
                paddingY={1}
              >
                {group}
              </Text>
            )}
            {appDestinations
              .filter((destination) => destination.group === group)
              .map((destination) => {
                const tag = destinationTag(destination, user?.tier)

                return (
                  <NavItem
                    key={destination.to}
                    icon={destination.icon}
                    label={destination.label}
                    to={destination.to}
                    tooltip={destinationTooltip(destination, user?.tier)}
                    trailing={
                      tag === 'comingSoon' ? (
                        <ComingSoonBadge size='xs' />
                      ) : tag === 'pro' ? (
                        <PlanBadge size='xs' tier='pro' />
                      ) : null
                    }
                    {...item}
                  />
                )
              })}
          </Stack>
        ))}
        <Stack gap={1} marginTop='auto'>
          <NavItem
            icon={storeIcons[user?.extensionStore ?? 'chrome']}
            label={installLabel}
            to={store.url}
            tooltip={installLabel}
            trailing={
              <Icon boxSize={3.5} color='fg.subtle'>
                <LuArrowUpRight />
              </Icon>
            }
            {...item}
          />
        </Stack>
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

// The desktop sidebar from lg up (an icon rail when collapsed): part of the
// app chrome, with no surface of its own. Below lg it lives in a drawer. Its
// width follows the shell's --app-sidebar-width variable.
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
    hideBelow='lg'
    insetY={0}
    transitionDuration='moderate'
    transitionProperty='width'
    transitionTimingFunction='default'
  >
    <SidebarContent collapsed={collapsed} user={user} />
  </Flex>
)
