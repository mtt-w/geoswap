import type { ReactNode } from 'react'
import type { AppUser } from '@/lib/appUser.server'
import { Box, Flex, Stack, Text } from '@chakra-ui/react'

import { chromeColor, panelColor } from './appColors'
import { AppSidebar } from './appSidebar'
import { AppTopBar } from './appTopBar'
import { PageHeader, type PageHeaderProps } from './pageHeader'
import { useSidebarState } from './useSidebarState'

export const railWidth = '340px'

export interface AppShellProps extends PageHeaderProps {
  children: ReactNode
  description: string
  /**
   * Fill the panel edge to edge, with no padding, instead of the capped page
   * column. The page renders its own introduction and spacing.
   */
  fill?: boolean
  /**
   * A full-height column beside the content from lg up. Below lg it follows
   * the content in the page flow.
   */
  rail?: ReactNode
  /** Which side of the content the rail sits on from lg up. */
  railPlacement?: 'start' | 'end'
  user?: AppUser
}

// Signed-in layout: the sidebar and top bar sit on the app chrome, and each
// page lives on one rounded panel inset into it, with a slim header bar. From
// lg up the sidebar is fixed and the panel fills the rest of the viewport,
// scrolling inside; below lg the sidebar is a drawer and the page scrolls.
// The sidebar is out of flow, so the panel is a plain block that never
// widens to fit wide children.
export const AppShell = ({
  children,
  description,
  fill = false,
  rail,
  railPlacement = 'end',
  user,
  ...header
}: AppShellProps) => {
  // A page with a rail collapses the sidebar below xl (in CSS, without
  // touching the saved preference) to keep its content usable.
  const sidebar = useSidebarState(user?.sidebar, {
    autoCollapseBelowXl: Boolean(rail)
  })
  const start = railPlacement === 'start'
  // A start rail comes first in the document, so it is also first for
  // keyboard users; below lg it still stacks after the content.
  const railColumn = rail ? (
    <Flex
      as='aside'
      flexDirection='column'
      flexShrink={0}
      order={{ base: 1, lg: 0 }}
      overflow={{ lg: 'hidden' }}
      width={{ lg: railWidth }}
      borderColor='border'
      borderTopWidth={{ base: 1, lg: 0 }}
      borderRightWidth={{ lg: start ? 1 : 0 }}
      borderLeftWidth={{ lg: start ? 0 : 1 }}
    >
      {rail}
    </Flex>
  ) : null

  return (
    <Box
      flex={1}
      minHeight='100dvh'
      paddingStart={{ lg: 'var(--app-sidebar-width)' }}
      background={chromeColor}
      css={{ '--app-sidebar-width': sidebar.width }}
      transitionDuration='moderate'
      transitionProperty='padding-inline-start'
      transitionTimingFunction='default'
    >
      <AppSidebar collapsed={sidebar.collapse} user={user} />
      <AppTopBar
        onToggleSidebar={sidebar.toggle}
        sidebarCollapsed={sidebar.collapse}
        user={user}
      />
      <Flex
        flexDirection='column'
        overflow={{ lg: 'hidden' }}
        height={{ lg: 'calc(100dvh - {sizes.12} - {spacing.2})' }}
        marginStart={{ base: 2, lg: 0 }}
        marginEnd={2}
        marginBottom={2}
        background={panelColor}
        borderWidth={1}
        borderColor='border'
        boxShadow='xs'
        rounded='xl'
      >
        <PageHeader {...header} />
        <Flex
          flexDirection={{ base: 'column', lg: 'row' }}
          flex={1}
          overflow={{ lg: 'hidden' }}
        >
          {start ? railColumn : null}
          <Box as='main' flex={1} overflowY={{ lg: 'auto' }}>
            {fill ? (
              children
            ) : (
              <Stack
                gap={{ base: 5, md: 6 }}
                maxWidth='1200px'
                paddingTop={{ base: 5, md: 6 }}
                paddingBottom={{ base: 10, md: 12 }}
                marginX='auto'
                paddingX={{ base: 4, md: 6, lg: 8 }}
              >
                <Text maxWidth='2xl' color='fg.muted' fontSize='sm'>
                  {description}
                </Text>
                {children}
              </Stack>
            )}
          </Box>
          {start ? null : railColumn}
        </Flex>
      </Flex>
    </Box>
  )
}
