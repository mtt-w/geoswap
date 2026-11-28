import { Box, Heading, Text, type BoxProps } from '@chakra-ui/react'

// Full-width band (hairlines go on this element) with a centered 1280px
// container inside. The page keeps one flat background, so sections separate
// purely through hairline rules.
const Section = ({
  children,
  innerProps,
  ...rest
}: BoxProps & { innerProps?: BoxProps }) => (
  // In-page links (#formats, #pricing) land clear of the sticky nav.
  <Box as='section' scrollMarginTop='14' {...rest}>
    <Box
      maxWidth='1280px'
      marginX='auto'
      paddingX={6}
      paddingY={{ base: '64px', md: '96px' }}
      {...innerProps}
    >
      {children}
    </Box>
  </Box>
)

// Mono uppercase micro-label ("FORMATS", "ALSO USED BY").
const MicroLabel = (props: BoxProps) => (
  <Text
    color='fg.muted'
    fontFamily='mono'
    fontSize='xs'
    letterSpacing='0.04em'
    textTransform='uppercase'
    {...props}
  />
)

const SectionHeading = (props: BoxProps) => (
  <Heading
    as='h2'
    fontSize={{ base: '30px', md: '36px' }}
    fontWeight='semibold'
    lineHeight='1.1'
    letterSpacing='-0.03em'
    {...props}
  />
)

export { MicroLabel, Section, SectionHeading }
