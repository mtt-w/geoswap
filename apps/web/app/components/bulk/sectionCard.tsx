import type { ReactNode } from 'react'
import { Card, Circle, Heading, HStack, Stack, Text } from '@chakra-ui/react'

interface SectionCardProps {
  children: ReactNode
  description: string
  step: number
  title: string
}

export const SectionCard = ({
  children,
  description,
  step,
  title
}: SectionCardProps) => {
  return (
    <Card.Root rounded='2xl' size='sm'>
      <Card.Header paddingBottom={0}>
        <HStack alignItems='center' gap={3}>
          <Circle
            flexShrink={0}
            color='blue.fg'
            fontSize='sm'
            fontWeight='bold'
            background='blue.subtle'
            size={8}
          >
            {step}
          </Circle>
          <Stack gap={0}>
            <Heading as='h2' size='md'>
              {title}
            </Heading>
            <Text color='fg.muted' fontSize='sm'>
              {description}
            </Text>
          </Stack>
        </HStack>
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card.Root>
  )
}
