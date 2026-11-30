import { useCallback, type ReactNode } from 'react'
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
  /**
   * Below lg, stick the page header under the top bar. Its height is shared
   * as --page-header-height, for anything sticky to sit beneath it.
   */
  stickyHeader?: boolean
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
  stickyHeader = false,
  user,
  ...header
}: AppShellProps) => {
  // Collapsed only when the user collapses it; below lg it is a drawer.
  const sidebar = useSidebarState(user?.sidebar)
  const start = railPlacement === 'start'
  // Shares the sticky header's height with the panel, without re-rendering.
  const measureHeader = useCallback((header: HTMLDivElement | null) => {
    if (!header) return
    const observer = new ResizeObserver(() =>
      header.parentElement?.style.setProperty(
        '--page-header-height',
        `${header.offsetHeight}px`
      )
    )
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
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
      {/* Below lg the panel is at least the viewport under the top bar, so a
          short page still fills the screen and a fill page can stretch. */}
      <Flex
        flexDirection='column'
        overflow={{ lg: 'hidden' }}
        height={{ lg: 'calc(100dvh - {sizes.12} - {spacing.2})' }}
        minHeight={{
          base: 'calc(100dvh - {sizes.12} - {spacing.2})',
          lg: 'auto'
        }}
        marginStart={{ base: 2, lg: 0 }}
        marginEnd={2}
        marginBottom={2}
        background={panelColor}
        borderWidth={1}
        borderColor='border'
        boxShadow='xs'
        rounded='xl'
      >
        <PageHeader
          ref={stickyHeader ? measureHeader : undefined}
          {...header}
          leadWidth={rail && start ? railWidth : undefined}
          sticky={stickyHeader}
        />
        <Flex
          flexDirection={{ base: 'column', lg: 'row' }}
          flex={1}
          overflow={{ lg: 'hidden' }}
        >
          {start ? railColumn : null}
          {/* A fill page's content is a column it can stretch to fill. */}
          <Box
            as='main'
            flexDirection='column'
            flex={1}
            display={fill ? 'flex' : undefined}
            overflowY={{ lg: 'auto' }}
          >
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
