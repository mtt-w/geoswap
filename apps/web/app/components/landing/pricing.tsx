import { pricingTiers } from '@/components/landing/data'
import {
  goldColor,
  primaryButtonStyle,
  proHighlightStyle
} from '@/components/landing/primitives'
import {
  MicroLabel,
  Section,
  SectionHeading
} from '@/components/landing/section'
import {
  Button,
  Flex,
  Heading,
  Icon,
  List,
  SimpleGrid,
  Text
} from '@chakra-ui/react'
import { LuCheck } from 'react-icons/lu'

const Pricing = () => (
  <Section id='pricing' borderTop='1px solid' borderColor='border'>
    <SectionHeading marginBottom={3}>Pricing</SectionHeading>
    <Text marginBottom={10} color='fg.muted'>
      The converter is free. Pro and Team are on the way.
    </Text>
    <SimpleGrid
      gap={4}
      gridTemplateColumns='repeat(auto-fit, minmax(min(100%, 280px), 1fr))'
    >
      {pricingTiers.map((tier) => (
        <Flex
          key={tier.name}
          flexDirection='column'
          gap={4}
          padding={7}
          border='1px solid'
          borderColor={
            tier.highlight ? proHighlightStyle.borderColor : 'border'
          }
          rounded='lg'
        >
          <Flex alignItems='center' justifyContent='space-between'>
            <Heading as='h3' fontSize='md' fontWeight='semibold'>
              {tier.name}
            </Heading>
            <MicroLabel
              color={tier.highlight ? goldColor : 'fg.muted'}
              fontSize='11px'
            >
              {tier.availability === 'comingSoon' ? 'Coming soon' : 'Available'}
            </MicroLabel>
          </Flex>
          {/* An unpriced tier shares the $0 line box so the CTAs stay aligned. */}
          <Text
            color={tier.availability === 'comingSoon' ? 'fg.muted' : 'fg'}
            fontSize='32px'
            fontWeight='semibold'
            lineHeight='1.2'
            letterSpacing='-0.02em'
          >
            {tier.price}
          </Text>
          <Text
            minHeight={{ md: '3em' }}
            color='fg.muted'
            fontSize='sm'
            lineHeight='1.5'
          >
            {tier.blurb}
          </Text>
          {tier.availability === 'comingSoon' ? (
            <Button
              width='full'
              colorPalette={tier.highlight ? 'yellow' : 'gray'}
              disabled
              rounded='md'
              variant={tier.highlight ? 'solid' : 'outline'}
            >
              {tier.cta}
            </Button>
          ) : (
            <Button
              width='full'
              asChild
              colorPalette='blue'
              css={primaryButtonStyle}
              rounded='md'
              variant='solid'
            >
              <a href='#converter'>{tier.cta}</a>
            </Button>
          )}
          <List.Root gap={2.5} marginTop={2} fontSize='sm' listStyle='none'>
            {tier.features.map((feature) => (
              <List.Item key={feature} alignItems='flex-start' gap={2.5}>
                <List.Indicator
                  asChild
                  flex='none'
                  boxSize={3.5}
                  marginTop={1}
                  color={tier.highlight ? goldColor : 'fg'}
                >
                  <Icon>
                    <LuCheck />
                  </Icon>
                </List.Indicator>
                {feature}
              </List.Item>
            ))}
          </List.Root>
        </Flex>
      ))}
    </SimpleGrid>
  </Section>
)

export { Pricing }
