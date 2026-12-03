import type { ReactNode } from 'react'
import { Breadcrumb, Flex, Heading, type HeadingProps } from '@chakra-ui/react'
import { LuArrowLeft, LuChevronRight } from 'react-icons/lu'
import { Link } from 'react-router'

// The page's title, the header's h1. It forwards its props, so the
// breadcrumb can mark it as the current page.
const PageTitle = (props: HeadingProps) => (
  <Heading
    as='h1'
    color='fg'
    fontSize='sm'
    fontWeight='semibold'
    lineHeight='1.2'
    {...props}
  />
)

// The panel's slim header bar, as on the web app's pages: the title, then
// page actions on the right. A page away from the converter can lead with a
// way back to it, as a breadcrumb.
export const PageHeader = ({
  actions,
  backToConvert = false,
  title
}: {
  actions?: ReactNode
  backToConvert?: boolean
  title: string
}) => (
  <Flex
    as='header'
    alignItems='center'
    justifyContent='space-between'
    flexShrink={0}
    gap={2}
    minHeight={12}
    borderColor='border'
    borderBottomWidth={1}
    paddingX={5}
    paddingY={2}
  >
    {backToConvert ? (
      <Breadcrumb.Root size='sm'>
        <Breadcrumb.List gap={1.5}>
          <Breadcrumb.Item>
            {/* Back to the result as it was; the logo starts over instead. */}
            <Breadcrumb.Link
              gap={1.5}
              color='fg.muted'
              fontSize='sm'
              fontWeight='medium'
              _hover={{ color: 'fg', textDecoration: 'none' }}
              asChild
            >
              <Link to='/'>
                <LuArrowLeft />
                Convert
              </Link>
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator color='fg.subtle'>
            <LuChevronRight />
          </Breadcrumb.Separator>
          <Breadcrumb.Item>
            <Breadcrumb.CurrentLink asChild>
              <PageTitle>{title}</PageTitle>
            </Breadcrumb.CurrentLink>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
    ) : (
      <PageTitle>{title}</PageTitle>
    )}
    {actions}
  </Flex>
)
