import type { ReactNode } from 'react'
import { Box, Heading, Text, type BoxProps } from '@chakra-ui/react'

import { SectionTag } from './primitives'

// Section band + centered container. The page keeps one flat background, so
// sections separate purely through their intros.
const Section = ({ children, ...rest }: BoxProps) => (
  // In-page links (#features, #pricing) land with the intro clear of the
  // floating nav.
  <Box
    as='section'
    paddingY={{ base: '56px', md: '80px' }}
    scrollMarginTop='14'
    {...rest}
  >
    <Box maxWidth='1200px' marginX='auto' paddingX={{ base: 5, md: 8 }}>
      {children}
    </Box>
  </Box>
)

const SectionHead = ({
  tag,
  lead,
  children,
  ...rest
}: BoxProps & { tag: string; lead: string; children: ReactNode }) => (
  <Box maxWidth='720px' {...rest}>
    <SectionTag>{tag}</SectionTag>
    <Heading
      as='h2'
      marginTop={4}
      fontSize={{ base: '32px', md: '44px', lg: '52px' }}
      fontWeight='bold'
      lineHeight='1'
    >
      {children}
    </Heading>
    <Text marginTop={4} color='fg.muted' fontSize={{ base: 'md', md: 'lg' }}>
      {lead}
    </Text>
  </Box>
)

export { Section, SectionHead }
