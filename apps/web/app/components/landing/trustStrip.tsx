import { trustItems } from '@/components/landing/data'
import { Section } from '@/components/landing/section'
import { Flex, Heading, SimpleGrid, Text } from '@chakra-ui/react'

const TrustStrip = () => (
  <Section
    aria-label='How GeoSwap reports results'
    innerProps={{ paddingTop: '56px', paddingBottom: '96px' }}
  >
    <SimpleGrid
      gridTemplateColumns='repeat(auto-fit, minmax(min(100%, 240px), 1fr))'
      borderColor='border'
      borderTopWidth='1px'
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
