import { useRef, useState } from 'react'
import { ColorModeButton, Logo } from '@/components/ui'
import type { AppUser } from '@/lib/appUser.server'
import {
  CloseButton,
  Drawer,
  Flex,
  Icon,
  IconButton,
  Link,
  Portal
} from '@chakra-ui/react'
import { LuMenu, LuPanelLeftClose, LuPanelLeftOpen } from 'react-icons/lu'
import { href, Link as RouterLink } from 'react-router'

import { chromeColor, chromeHoverColor } from './appColors'
import { chromeRowHeight, SidebarContent, sidebarWidth } from './appSidebar'
import { QuickConvert } from './quickConvert'
import {
  isCollapsedNow,
  useIsXl,
  type SidebarCollapse
} from './useSidebarState'

// Below lg the sidebar opens from the top bar as a drawer.
const SidebarDrawer = ({ user }: { user?: AppUser }) => {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  return (
    <Drawer.Root
      initialFocusEl={() => closeRef.current}
      onOpenChange={(event) => setOpen(event.open)}
      open={open}
      placement='start'
    >
      <Drawer.Trigger asChild>
        <IconButton
          _hover={{ background: chromeHoverColor }}
          aria-label='Open navigation'
          hideFrom='lg'
          rounded='md'
          size='sm'
          variant='ghost'
        >
          <LuMenu />
        </IconButton>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content
            width={sidebarWidth}
            background={chromeColor}
            aria-label='Navigation'
          >
            <SidebarContent
              onNavigate={() => setOpen(false)}
              portalled={false}
              user={user}
            />
            <Drawer.CloseTrigger asChild top={2} insetEnd={2}>
              <CloseButton ref={closeRef} size='sm' />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}

// The desktop collapse toggle. Its icon follows the collapse value in CSS;
// the ARIA state comes from the viewport once hydrated.
const SidebarToggle = ({
  collapsed,
  onToggle
}: {
  collapsed: SidebarCollapse
  onToggle: () => void
}) => {
  const collapsedNow = isCollapsedNow(collapsed, useIsXl())
  const responsive = collapsed === 'belowXl' ? ('xl' as const) : undefined

  return (
    <IconButton
      color='fg.muted'
      _hover={{ color: 'fg', background: chromeHoverColor }}
      _expanded={{ background: 'transparent' }}
      aria-expanded={!collapsedNow}
      aria-label={collapsedNow ? 'Expand sidebar' : 'Collapse sidebar'}
      hideBelow='lg'
      onClick={onToggle}
      rounded='md'
      size='sm'
      variant='ghost'
    >
      {collapsed === false ? null : (
        <Icon hideFrom={responsive}>
          <LuPanelLeftOpen />
        </Icon>
      )}
      {collapsed === true ? null : (
        <Icon hideBelow={responsive}>
          <LuPanelLeftClose />
        </Icon>
      )}
    </IconButton>
  )
}

// The chrome row above the page panel: the sidebar toggle (a drawer and the
// logo mark below lg), the always-present coordinate converter in the
// middle, and the theme toggle. It shares the chrome background, so the
// page panel reads as the only surface.
export const AppTopBar = ({
  onToggleSidebar,
  sidebarCollapsed = false,
  user
}: {
  onToggleSidebar?: () => void
  sidebarCollapsed?: SidebarCollapse
  user?: AppUser
}) => (
  <Flex
    as='header'
    position='sticky'
    zIndex='docked'
    top={0}
    alignItems='center'
    gap={2}
    height={chromeRowHeight}
    background={chromeColor}
    paddingX={2}
  >
    <Flex alignItems='center' flex='1 1 0' gap={1}>
      <SidebarDrawer user={user} />
      <Link display='flex' color='fg' asChild hideFrom='lg'>
        <RouterLink aria-label='GeoSwap home' to={href('/')}>
          <Logo height='16px' width='auto' variant='mark' />
        </RouterLink>
      </Link>
      {onToggleSidebar ? (
        <SidebarToggle
          collapsed={sidebarCollapsed}
          onToggle={onToggleSidebar}
        />
      ) : null}
    </Flex>
    <QuickConvert flex='0 1 560px' />
    <Flex justifyContent='flex-end' flex='1 1 0'>
      <ColorModeButton
        color='fg.muted'
        _hover={{ color: 'fg', background: chromeHoverColor }}
        rounded='md'
        size='sm'
      />
    </Flex>
  </Flex>
)
