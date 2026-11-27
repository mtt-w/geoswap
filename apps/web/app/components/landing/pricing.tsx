import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import { LuCheck } from 'react-icons/lu'

import { pricingTiers } from './data'
import { goldColor, proHighlightStyle, raisedColor } from './primitives'
import { Section, SectionHead } from './section'

const Pricing = () => (
  <Section id='pricing'>
    <SectionHead
      tag='Pricing'
      lead='Core parsing and conversion run in your browser. Pro and Team are coming soon with bulk tools, exports, and shared settings.'
      marginX='auto'
      maxWidth='640px'
      marginBottom={12}
      textAlign='center'
    >
      Start free. Upgrade when you need more.
    </SectionHead>
    <SimpleGrid alignItems='stretch' gap={4.5} columns={{ base: 1, lg: 3 }}>
      {pricingTiers.map((tier) => (
        <Flex
          key={tier.name}
          flexDirection='column'
          padding={7}
          background={raisedColor}
          border='1px solid'
          borderColor='border'
          boxShadow='xs'
          rounded='lg'
          {...(tier.highlight && proHighlightStyle)}
        >
          <Flex alignItems='center' gap={2.5}>
            <Text fontSize='md' fontWeight='bold'>
              {tier.name}
            </Text>
            {tier.highlight && (
              <Badge
                fontFamily='mono'
                fontWeight='bold'
                textTransform='uppercase'
                colorPalette='yellow'
                size='xs'
                variant='subtle'
              >
                Most popular
              </Badge>
            )}
          </Flex>
          <Text minHeight='2lh' marginTop={1.5} color='fg.muted' fontSize='sm'>
            {tier.blurb}
          </Text>
          <Flex
            alignItems='baseline'
            gap={1.5}
            marginTop={3.5}
            marginBottom={5}
          >
            {/* An unpriced tier reads as a muted status, not a price; its
                line box matches the $0 price so the buttons stay aligned. */}
            <Span
              color={tier.availability === 'comingSoon' ? 'fg.muted' : 'fg'}
              fontSize={tier.availability === 'comingSoon' ? '28px' : '46px'}
              fontWeight='bold'
              lineHeight={tier.availability === 'comingSoon' ? '50px' : '1.08'}
              letterSpacing={
                tier.availability === 'comingSoon' ? '0' : '-0.035em'
              }
            >
              {tier.price}
            </Span>
            {tier.unit && (
              <Span color='fg.subtle' fontFamily='mono' fontSize='sm'>
                {tier.unit}
              </Span>
            )}
          </Flex>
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
              colorPalette={tier.highlight ? 'yellow' : 'gray'}
              rounded='md'
              variant={tier.highlight ? 'solid' : 'outline'}
            >
              <a href='#cta'>{tier.cta}</a>
            </Button>
          )}
          <Box
            height='1px'
            marginTop={6}
            marginBottom={4.5}
            background='border'
          />
          <Flex flexDirection='column' gap={3}>
            {tier.features.map((feature) => (
              <Flex
                key={feature}
                alignItems='flex-start'
                gap={2.5}
                fontSize='sm'
              >
                <Icon
                  flex='none'
                  boxSize={4}
                  marginTop={0.5}
                  color={tier.highlight ? goldColor : 'fg.muted'}
                >
                  <LuCheck />
                </Icon>
                <Text lineHeight='1.4'>{feature}</Text>
              </Flex>
            ))}
          </Flex>
        </Flex>
      ))}
    </SimpleGrid>
  </Section>
)

export { Pricing }
