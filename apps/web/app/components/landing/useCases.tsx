import { alsoUsedBy, geoswapUseCases } from '@/components/landing/data'
import { PackageCallout } from '@/components/landing/packageCallout'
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
    {/* The 1px gap over a border-coloured grid draws the dividers. */}
    <SimpleGrid
      gap='1px'
      overflow='hidden'
      background='border'
      borderWidth='1px'
      borderColor='border'
      columns={{ base: 1, md: 2, xl: 4 }}
      rounded='lg'
    >
      {geoswapUseCases.map((useCase, index) => (
        <Flex
          key={useCase.who}
          flexDirection='column'
          gap={2.5}
          minHeight='160px'
          padding={7}
          background='bg.page'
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
    <PackageCallout />
  </Section>
)

export { UseCases }
