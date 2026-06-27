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
          <Text minHeight='38px' marginTop={1.5} color='fg.muted' fontSize='sm'>
            {tier.blurb}
          </Text>
          <Flex
            alignItems='baseline'
            gap={1.5}
            marginTop={3.5}
            marginBottom={5}
          >
            <Span
              fontSize={
                tier.availability === 'comingSoon'
                  ? { base: '34px', md: '38px' }
                  : '46px'
              }
              fontWeight='bold'
              lineHeight='1.08'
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
