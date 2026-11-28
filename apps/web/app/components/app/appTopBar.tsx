import { useRef, useState } from 'react'
import { surfaceColor } from '@/components/landing/primitives'
import { ColorModeButton, Logo } from '@/components/ui'
import type { AppUser } from '@/lib/appUser.server'
import {
  Breadcrumb,
  CloseButton,
  Drawer,
  Flex,
  Icon,
  IconButton,
  Link,
  Portal,
  Spacer
} from '@chakra-ui/react'
import { LuMenu, LuPanelLeftClose, LuPanelLeftOpen } from 'react-icons/lu'
import { Link as RouterLink } from 'react-router'

import { SidebarContent, sidebarWidth } from './appSidebar'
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
            background={surfaceColor}
            aria-label='Navigation'
          >
            <SidebarContent
              onNavigate={() => setOpen(false)}
              portalled={false}
              user={user}
            />
            <Drawer.CloseTrigger asChild top={2.5} insetEnd={2}>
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
      marginStart={-2}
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

// Quiet sticky bar above the content: drawer trigger and logo on small
// screens; the sidebar collapse toggle and a section breadcrumb on large ones;
// and the theme toggle.
export const AppTopBar = ({
  onToggleSidebar,
  section,
  sidebarCollapsed = false,
  user
}: {
  onToggleSidebar?: () => void
  section: string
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
    height='14'
    background='bg.muted/85'
    borderBottom='1px solid {colors.border}'
    backdropFilter='blur(12px) saturate(160%)'
    paddingX={{ base: 3, md: 5, lg: 8 }}
  >
    <SidebarDrawer user={user} />
    <Link display='flex' color='fg' asChild hideFrom='lg'>
      <RouterLink aria-label='GeoSwap home' to='/'>
        <Logo height='18px' width='auto' marginTop={1} />
      </RouterLink>
    </Link>
    {onToggleSidebar ? (
      <SidebarToggle collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />
    ) : null}
    <Breadcrumb.Root hideBelow='lg' size='sm'>
      <Breadcrumb.List>
        <Breadcrumb.Item color='fg.muted'>GeoSwap</Breadcrumb.Item>
        <Breadcrumb.Separator />
        <Breadcrumb.Item>
          <Breadcrumb.CurrentLink>{section}</Breadcrumb.CurrentLink>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb.Root>
    <Spacer />
    <ColorModeButton size='sm' />
  </Flex>
)
