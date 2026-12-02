import {
  goldColor,
  primaryButtonStyle,
  proHighlightStyle
} from '@/components/landing/primitives'
import { MicroLabel } from '@/components/landing/section'
import type { Tier } from '@/lib/entitlements.server'
import {
  Button,
  Flex,
  Heading,
  Icon,
  List,
  Span,
  Stack,
  Text
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuCheck } from 'react-icons/lu'
import { href, Link } from 'react-router'

import { tierLabels } from './planBadge'

export interface ProFeatureAccessProps {
  description: string
  features: string[]
  icon: IconType
  title: string
  tier: Tier
}

// Explains a Pro feature to a signed-in user whose plan doesn't include it,
// centred in the page like the bulk upload's empty state. The plan card is
// the pricing section's Pro card: a hairline gold edge, a mono availability
// tag, and gold checks. Billing isn't built, so there is deliberately no
// upgrade/checkout action.
export const ProFeatureAccess = ({
  description,
  features,
  icon: FeatureIcon,
  title,
  tier
}: ProFeatureAccessProps) => (
  <Flex
    alignItems='center'
    justifyContent='center'
    flex={1}
    paddingX={{ base: 4, md: 6 }}
    paddingY={{ base: 10, md: 12 }}
  >
    <Stack gap={6} width='full' maxWidth='md'>
      <Stack alignItems='center' gap={3} textAlign='center'>
        <Icon boxSize={7} color={goldColor}>
          <FeatureIcon />
        </Icon>
        <Heading
          as='h2'
          fontSize={{ base: 'xl', md: '2xl' }}
          fontWeight='semibold'
          letterSpacing='-0.02em'
        >
          {title}
        </Heading>
        <Text color='fg.muted' fontSize='sm'>
          {description}
        </Text>
      </Stack>

      <Stack
        gap={4}
        padding={{ base: 5, md: 6 }}
        borderWidth={1}
        borderColor={proHighlightStyle.borderColor}
        rounded='lg'
      >
        <Flex alignItems='center' justifyContent='space-between'>
          <Heading as='h3' fontSize='md' fontWeight='semibold'>
            Pro
          </Heading>
          <MicroLabel color={goldColor} fontSize='11px'>
            Coming soon
          </MicroLabel>
        </Flex>
        <Text color='fg.muted' fontSize='sm'>
          Pro is in early access while billing is built. Subscriptions
          aren&apos;t available yet.
        </Text>
        <List.Root gap={2.5} fontSize='sm' listStyle='none'>
          {features.map((feature) => (
            // A flex row, so a wrapped line stays beside its check.
            <List.Item
              key={feature}
              alignItems='flex-start'
              gap={2.5}
              display='flex'
            >
              <List.Indicator
                asChild
                flex='none'
                boxSize={3.5}
                marginTop={1}
                color={goldColor}
              >
                <Icon>
                  <LuCheck />
                </Icon>
              </List.Indicator>
              <Span>{feature}</Span>
            </List.Item>
          ))}
        </List.Root>
      </Stack>

      <Stack alignItems='center' gap={3}>
        <Flex justifyContent='center' flexWrap='wrap' gap={2}>
          <Button
            asChild
            colorPalette='blue'
            css={primaryButtonStyle}
            size='sm'
          >
            <Link to={href('/convert')}>Convert a coordinate</Link>
          </Button>
          <Button asChild size='sm' variant='outline'>
            <Link to={href('/account')}>View your plan</Link>
          </Button>
        </Flex>
        <Text color='fg.subtle' fontSize='xs'>
          Your account is on the {tierLabels[tier]} plan.
        </Text>
      </Stack>
    </Stack>
  </Flex>
)
