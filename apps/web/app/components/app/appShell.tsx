import type { ReactNode } from 'react'
import { surfaceColor } from '@/components/landing/primitives'
import type { AppUser } from '@/lib/appUser.server'
import { Box, Flex, Stack } from '@chakra-ui/react'

import { AppSidebar } from './appSidebar'
import { AppTopBar } from './appTopBar'
import { PageHeader, type PageHeaderProps } from './pageHeader'
import { useSidebarState } from './useSidebarState'

export const railWidth = '340px'

export interface AppShellProps extends PageHeaderProps {
  children: ReactNode
  /**
   * Fill the viewport below the top bar, edge to edge, instead of the capped
   * page column. The page renders its own compact header.
   */
  fill?: boolean
  /**
   * A full-height panel docked to the right edge from lg up, mirroring the
   * app sidebar. Below lg it follows the content in the page flow.
   */
  rail?: ReactNode
  user?: AppUser
}

// Signed-in dashboard layout: a fixed sidebar (a drawer below lg), a quiet
// top bar, and a fluid content column capped at 1440px. The sidebar (and an
// optional right rail) are out of flow, so the content column is a plain
// block that never widens to fit wide children.
export const AppShell = ({
  children,
  fill = false,
  rail,
  user,
  ...header
}: AppShellProps) => {
  // A page with a right-hand rail collapses the sidebar below xl (in CSS,
  // without touching the saved preference) to keep its center usable.
  const sidebar = useSidebarState(user?.sidebar, {
    autoCollapseBelowXl: Boolean(rail)
  })

  return (
    <Box
      flex={1}
      paddingStart={{ lg: 'var(--app-sidebar-width)' }}
      paddingEnd={rail ? { lg: railWidth } : undefined}
      background='bg.muted'
      css={{ '--app-sidebar-width': sidebar.width }}
      transitionDuration='moderate'
      transitionProperty='padding-inline-start'
      transitionTimingFunction='default'
    >
      <AppSidebar collapsed={sidebar.collapse} user={user} />
      <AppTopBar
        onToggleSidebar={sidebar.toggle}
        section={header.title}
        sidebarCollapsed={sidebar.collapse}
        user={user}
      />
      {fill ? (
        <Box
          as='main'
          height={{ lg: 'calc(100dvh - {sizes.14})' }}
          paddingTop={{ base: 6, md: 8 }}
          paddingBottom={{ base: 4, md: 6 }}
          paddingX={{ base: 4, md: 6, lg: 8 }}
        >
          {children}
        </Box>
      ) : (
        <Stack
          as='main'
          gap={{ base: 6, md: 8 }}
          maxWidth='1440px'
          paddingTop={{ base: 6, md: 8 }}
          paddingBottom={{ base: 12, md: 16 }}
          marginX='auto'
          paddingX={{ base: 4, md: 6, lg: 8 }}
        >
          <PageHeader {...header} />
          {children}
        </Stack>
      )}
      {rail ? (
        <Flex
          as='aside'
          position={{ lg: 'fixed' }}
          zIndex='docked'
          right={0}
          flexDirection='column'
          width={{ lg: railWidth }}
          background={surfaceColor}
          borderTop={{ base: '1px solid {colors.border}', lg: 'none' }}
          borderLeft={{ lg: '1px solid {colors.border}' }}
          insetY={{ lg: 0 }}
        >
          {rail}
        </Flex>
      ) : null}
    </Box>
  )
}
