import { alsoUsedBy, useCases } from '@/components/landing/data'
import {
  MicroLabel,
  Section,
  SectionHeading
} from '@/components/landing/section'
import { Flex, Heading, SimpleGrid, Text } from '@chakra-ui/react'

const UseCases = () => (
  <Section id='use-cases'>
    <SectionHeading marginBottom={10} maxWidth='560px'>
      For people who work with coordinates for a living.
    </SectionHeading>
    <SimpleGrid
      gridTemplateColumns='repeat(auto-fit, minmax(min(100%, 300px), 1fr))'
      borderColor='border'
      borderTopWidth='1px'
      borderLeftWidth='1px'
    >
      {useCases.map((useCase, index) => (
        <Flex
          key={useCase.who}
          flexDirection='column'
          gap={2.5}
          minHeight='160px'
          padding={7}
          borderColor='border'
          borderRightWidth='1px'
          borderBottomWidth='1px'
        >
          <MicroLabel>{String(index + 1).padStart(2, '0')}</MicroLabel>
          <Heading as='h3' marginTop={2} fontSize='17px' fontWeight='semibold'>
            {useCase.who}
          </Heading>
          <Text color='fg.muted' fontSize='sm' lineHeight='1.55'>
            {useCase.description}
          </Text>
        </Flex>
      ))}
    </SimpleGrid>
    <Flex alignItems='center' flexWrap='wrap' gap={2} marginTop={6}>
      <MicroLabel marginRight={2}>Also used by</MicroLabel>
      {alsoUsedBy.map((who) => (
        <Text
          key={who}
          color='fg.muted'
          fontSize='13px'
          border='1px solid'
          borderColor='border'
          paddingX={3}
          paddingY={1.5}
          rounded='full'
        >
          {who}
        </Text>
      ))}
    </Flex>
  </Section>
)

export { UseCases }
