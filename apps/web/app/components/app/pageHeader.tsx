import type { ReactNode } from 'react'
import { Flex, Heading, Stack, Text } from '@chakra-ui/react'

export interface PageHeaderProps {
  actions?: ReactNode
  badge?: ReactNode
  description: string
  title: string
}

export const PageHeader = ({
  actions,
  badge,
  description,
  title
}: PageHeaderProps) => (
  <Flex
    as='header'
    alignItems={{ base: 'flex-start', md: 'flex-end' }}
    justifyContent='space-between'
    flexDirection={{ base: 'column', md: 'row' }}
    gap={4}
  >
    <Stack gap={2}>
      <Flex alignItems='center' flexWrap='wrap' rowGap={1} columnGap={3}>
        <Heading
          as='h1'
          fontSize={{ base: '2xl', md: '3xl' }}
          fontWeight='bold'
          lineHeight='1.1'
          letterSpacing='-0.02em'
        >
          {title}
        </Heading>
        {badge}
      </Flex>
      <Text maxWidth='2xl' color='fg.muted'>
        {description}
      </Text>
    </Stack>
    {actions}
  </Flex>
)
