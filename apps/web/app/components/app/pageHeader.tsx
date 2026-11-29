import type { ReactNode } from 'react'
import { Flex, Heading } from '@chakra-ui/react'

export interface PageHeaderProps {
  actions?: ReactNode
  badge?: ReactNode
  title: string
}

// The slim bar across the top of the page panel: the page title, an optional
// status badge, and page actions on the right.
export const PageHeader = ({ actions, badge, title }: PageHeaderProps) => (
  <Flex
    as='header'
    alignItems='center'
    flexShrink={0}
    gap={2.5}
    minHeight='12'
    borderColor='border'
    borderBottomWidth={1}
    paddingX={{ base: 4, md: 5 }}
    paddingY={2}
  >
    <Heading as='h1' fontSize='sm' fontWeight='semibold' lineHeight='1.2'>
      {title}
    </Heading>
    {badge}
    {actions ? (
      <Flex alignItems='center' gap={2} marginStart='auto'>
        {actions}
      </Flex>
    ) : null}
  </Flex>
)
