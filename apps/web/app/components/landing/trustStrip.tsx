import { trustItems } from '@/components/landing/data'
import { Section } from '@/components/landing/section'
import { Flex, Heading, SimpleGrid, Text } from '@chakra-ui/react'

const TrustStrip = () => (
  <Section
    aria-label='How GeoSwap reports results'
    // The hero supplies the space above the hairline, so its dither reaches it.
    innerProps={{ paddingY: 0, paddingBottom: '96px' }}
  >
    <SimpleGrid
      borderColor='border'
      borderTopWidth='1px'
      columns={{ base: 1, sm: 2, lg: 4 }}
    >
      {trustItems.map((item) => (
        <Flex
          key={item.title}
          flexDirection='column'
          gap={2}
          paddingTop={6}
          paddingRight={6}
        >
          <Heading as='h3' fontSize='15px' fontWeight='semibold'>
            {item.title}
          </Heading>
          <Text color='fg.muted' fontSize='sm' lineHeight='1.55'>
            {item.description}
          </Text>
        </Flex>
      ))}
    </SimpleGrid>
  </Section>
)

export { TrustStrip }
