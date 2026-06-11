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
import { goldColor, raisedColor } from './primitives'
import { Section, SectionHead } from './section'

const Pricing = () => (
  <Section id='pricing'>
    <SectionHead
      tag='Pricing'
      lead='Core parsing and conversion run in your browser. Pro and Team add bulk tools, exports, and shared settings.'
      marginX='auto'
      maxWidth='640px'
      marginBottom={12}
      textAlign='center'
    >
      Start free. Upgrade when you need more.
    </SectionHead>
    <SimpleGrid columns={{ base: 1, lg: 3 }} gap={4.5} alignItems='stretch'>
      {pricingTiers.map((tier) => (
        <Flex
          key={tier.name}
          flexDirection='column'
          padding={7}
          rounded='lg'
          background={raisedColor}
          border='1px solid'
          borderColor='border'
          boxShadow='xs'
          // Pro is always gold — frosted glass over a gold tint, independent
          // of the brand blue.
          {...(tier.highlight && {
            borderWidth: '1.5px',
            borderColor: {
              base: 'yellow.600/55',
              _dark: 'yellow.400/55'
            },
            background: 'transparent',
            backgroundImage: {
              base: 'linear-gradient(0deg, {colors.yellow.600/13} 0%, {colors.white/40} 100%)',
              _dark:
                'linear-gradient(0deg, {colors.yellow.400/13} 0%, {colors.gray.800/26} 100%)'
            },
            backdropFilter: 'blur(16px) saturate(1.4)',
            boxShadow: {
              base: '0 24px 60px -28px {colors.yellow.600}, inset 0 1px 0 {colors.white/22}',
              _dark:
                '0 24px 60px -28px {colors.yellow.400}, inset 0 1px 0 {colors.white/22}'
            }
          })}
        >
          <Flex alignItems='center' gap={2.5}>
            <Text fontWeight='bold' fontSize='md'>
              {tier.name}
            </Text>
            {tier.highlight && (
              <Badge
                colorPalette='yellow'
                variant='subtle'
                size='xs'
                fontFamily='mono'
                fontWeight='bold'
                textTransform='uppercase'
              >
                Most popular
              </Badge>
            )}
          </Flex>
          <Text fontSize='sm' color='fg.muted' marginTop={1.5} minHeight='38px'>
            {tier.blurb}
          </Text>
          <Flex
            alignItems='baseline'
            gap={1.5}
            marginTop={3.5}
            marginBottom={5}
          >
            <Span
              fontSize='46px'
              fontWeight='extrabold'
              letterSpacing='-0.035em'
            >
              {tier.price}
            </Span>
            <Span fontFamily='mono' fontSize='sm' color='fg.subtle'>
              {tier.unit}
            </Span>
          </Flex>
          <Button
            asChild
            width='full'
            rounded='md'
            colorPalette={tier.highlight ? 'yellow' : 'gray'}
            variant={tier.highlight ? 'solid' : 'outline'}
          >
            <a href='#cta'>{tier.cta}</a>
          </Button>
          <Box
            height='1px'
            background='border'
            marginTop={6}
            marginBottom={4.5}
          />
          <Flex flexDirection='column' gap={3}>
            {tier.features.map((feature) => (
              <Flex
                key={feature}
                gap={2.5}
                alignItems='flex-start'
                fontSize='sm'
              >
                <Icon
                  as={LuCheck}
                  boxSize={4}
                  marginTop={0.5}
                  flex='none'
                  color={tier.highlight ? goldColor : 'fg.muted'}
                />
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
