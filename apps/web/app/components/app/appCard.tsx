import type { ReactNode } from 'react'
import { BentoIcon } from '@/components/landing/features'
import { Card, Flex, Heading, Text, type CardRootProps } from '@chakra-ui/react'
import type { IconType } from 'react-icons'

// The card surface shared by every signed-in page.
export const AppCard = (props: CardRootProps) => (
  <Card.Root boxShadow='xs' rounded='2xl' variant='outline' {...props} />
)

export interface AppCardHeaderProps {
  badge?: ReactNode
  description?: ReactNode
  icon?: IconType
  title: string
  tone?: 'blue' | 'lime'
}

export const AppCardHeader = ({
  badge,
  description,
  icon,
  title,
  tone
}: AppCardHeaderProps) => (
  <Card.Header flexDirection='row' alignItems='flex-start' gap={4}>
    {icon ? <BentoIcon icon={icon} tone={tone} /> : null}
    <Flex flexDirection='column' flex={1} gap={1}>
      <Flex alignItems='center' flexWrap='wrap' gap={2}>
        <Heading as='h2' size='md'>
          {title}
        </Heading>
        {badge}
      </Flex>
      {description ? (
        <Text color='fg.muted' fontSize='sm'>
          {description}
        </Text>
      ) : null}
    </Flex>
  </Card.Header>
)
