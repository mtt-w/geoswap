import type { ReactNode } from 'react'
import { Circle, Heading, HStack, Stack, Text } from '@chakra-ui/react'

interface RailSectionProps {
  children: ReactNode
  description: string
  step: number
  title: string
}

// One numbered section of the conversion settings rail, divided from the next
// by a rule rather than nested in a card.
export const RailSection = ({
  children,
  description,
  step,
  title
}: RailSectionProps) => (
  <Stack
    as='section'
    gap={5}
    borderBottom='1px solid {colors.border}'
    paddingX={5}
    paddingY={5}
  >
    <HStack alignItems='flex-start' gap={3}>
      <Circle
        flexShrink={0}
        color='blue.fg'
        fontSize='xs'
        fontWeight='bold'
        background='blue.subtle'
        size={6}
      >
        {step}
      </Circle>
      <Stack gap={0.5}>
        <Heading as='h2' size='md'>
          {title}
        </Heading>
        <Text color='fg.muted' fontSize='xs'>
          {description}
        </Text>
      </Stack>
    </HStack>
    {children}
  </Stack>
)
