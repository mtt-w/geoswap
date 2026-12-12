import type { ReactNode, Ref } from 'react'
import { Flex, Heading } from '@chakra-ui/react'

export interface PageHeaderProps {
  actions?: ReactNode
  badge?: ReactNode
  /**
   * From lg, give the title its own section this wide, divided from the rest
   * of the bar, so the bar's two sections line up with a start rail and the
   * content below (as in Linear's split views).
   */
  leadWidth?: string
  ref?: Ref<HTMLDivElement>
  /**
   * Below lg, where the page scrolls, stick under the top bar so the title
   * and the page's own controls stay in reach.
   */
  sticky?: boolean
  stickyTop?: number | string
  roundedTop?: boolean
  title: string
  // Such as the open file: a row of its own below lg, then between the title
  // and the actions.
  toolbar?: ReactNode
}

const sectionPadding = { paddingX: { base: 4, md: 5 }, paddingY: 2 }

// The slim bar across the top of the page panel: the page title and an
// optional status badge, a toolbar section, and page actions on the right.
// Below lg the title and actions share the first row and the toolbar takes
// a row of its own beneath; from lg it is all one row, the toolbar between.
export const PageHeader = ({
  actions,
  badge,
  leadWidth,
  ref,
  roundedTop = true,
  sticky = false,
  stickyTop = 12,
  title,
  toolbar
}: PageHeaderProps) => (
  <Flex
    ref={ref}
    as='header'
    position={sticky ? { base: 'sticky', lg: 'static' } : undefined}
    zIndex={sticky ? 'docked' : undefined}
    top={sticky ? stickyTop : undefined}
    alignItems='stretch'
    flexWrap={{ base: 'wrap', lg: leadWidth ? 'nowrap' : 'wrap' }}
    flexShrink={0}
    minHeight='12'
    background={sticky ? 'bg.surface' : undefined}
    borderColor='border'
    borderBottomWidth={1}
    roundedTop={sticky && roundedTop ? 'xl' : undefined}
  >
    <Flex
      alignItems='center'
      flex={{ base: 1, lg: leadWidth ? 'none' : 1 }}
      gap={2.5}
      width={leadWidth ? { lg: leadWidth } : undefined}
      borderColor='border'
      borderRightWidth={leadWidth ? { lg: 1 } : 0}
      {...sectionPadding}
    >
      <Heading as='h1' fontSize='sm' fontWeight='semibold' lineHeight='1.2'>
        {title}
      </Heading>
      {badge}
    </Flex>
    {toolbar ? (
      <Flex
        alignItems='center'
        flexWrap={{ base: 'wrap', lg: 'nowrap' }}
        flex={{ base: '1 0 100%', lg: 1 }}
        order={2}
        gap={2}
        {...sectionPadding}
        paddingEnd={{ lg: 2 }}
        paddingTop={{ base: 0, lg: 2 }}
      >
        {toolbar}
      </Flex>
    ) : null}
    {actions ? (
      <Flex
        alignItems='center'
        flexShrink={0}
        order={{ base: 1, lg: 3 }}
        gap={2}
        // Full side padding, so the actions line up with the title when
        // they wrap onto a row of their own.
        {...sectionPadding}
      >
        {actions}
      </Flex>
    ) : null}
  </Flex>
)
