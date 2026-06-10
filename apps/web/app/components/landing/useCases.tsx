import { SimpleGrid } from '@chakra-ui/react'

import { useCases } from './data'
import { BentoIcon, CardDesc, CardTitle, FeatureCard } from './features'
import { Section, SectionHead } from './section'

const UseCases = () => (
  <Section id='usecases'>
    <SectionHead
      tag='Who uses it'
      lead='Wherever coordinates change hands between tools, GeoSwap is the layer that makes the handoff safe.'
      marginBottom={12}
    >
      Built for real geospatial work
    </SectionHead>
    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
      {useCases.map((useCase, index) => (
        <FeatureCard key={useCase.who}>
          <BentoIcon icon={useCase.icon} tone={index % 2 ? 'lime' : 'blue'} />
          <CardTitle>{useCase.who}</CardTitle>
          <CardDesc>{useCase.description}</CardDesc>
        </FeatureCard>
      ))}
    </SimpleGrid>
  </Section>
)

export { UseCases }
