import {
  goldColor,
  primaryButtonStyle,
  proHighlightStyle,
  raisedColor,
  surfaceColor
} from '@/components/landing/primitives'
import type { Tier } from '@/lib/entitlements.server'
import {
  Button,
  Card,
  Heading,
  List,
  SimpleGrid,
  Stack,
  Text
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuCheck } from 'react-icons/lu'
import { Link } from 'react-router'

import { AppCard, AppCardHeader } from './appCard'
import { PlanBadge, tierLabels } from './planBadge'

export interface ProFeatureAccessProps {
  description: string
  features: string[]
  icon: IconType
  title: string
  tier: Tier
}

// Explains a Pro feature to a signed-in user whose plan doesn't include it.
// Billing isn't built, so there is deliberately no upgrade/checkout action.
export const ProFeatureAccess = ({
  description,
  features,
  icon,
  title,
  tier
}: ProFeatureAccessProps) => (
  // The landing Pro card's gold treatment, on an opaque surface and with a
  // tighter glow: at this size the full landing glow washes the page.
  <AppCard
    {...proHighlightStyle}
    backgroundColor={surfaceColor}
    boxShadow={{
      base: '0 16px 40px -32px {colors.yellow.600}',
      _dark: '0 16px 40px -32px {colors.yellow.400}'
    }}
  >
    <AppCardHeader
      badge={<PlanBadge tier='pro' />}
      description={description}
      icon={icon}
      title={title}
    />
    <Card.Body>
      <SimpleGrid gap={{ base: 6, md: 10 }} columns={{ base: 1, md: 2 }}>
        <Stack gap={3}>
          <Heading as='h3' color='fg.muted' size='xs'>
            What&apos;s included
          </Heading>
          <List.Root gap={3} fontSize='sm' variant='plain'>
            {features.map((feature) => (
              <List.Item key={feature} alignItems='flex-start'>
                <List.Indicator asChild marginTop={0.5} color={goldColor}>
                  <LuCheck />
                </List.Indicator>
                {feature}
              </List.Item>
            ))}
          </List.Root>
        </Stack>
        <Stack
          alignSelf='start'
          gap={3}
          padding={5}
          fontSize='sm'
          background={raisedColor}
          border='1px solid'
          borderColor='border'
          rounded='xl'
        >
          <Heading as='h3' color='fg.muted' size='xs'>
            Current availability
          </Heading>
          <Text>
            Pro is in early access while billing is built. Subscriptions
            aren&apos;t available yet.
          </Text>
          <Text color='fg.muted'>
            Your account is on the {tierLabels[tier]} plan.
          </Text>
        </Stack>
      </SimpleGrid>
    </Card.Body>
    <Card.Footer flexWrap='wrap'>
      <Button asChild colorPalette='blue' css={primaryButtonStyle} size='sm'>
        <Link to='/convert'>Convert a coordinate</Link>
      </Button>
      <Button asChild size='sm' variant='outline'>
        <Link to='/account'>View your plan</Link>
      </Button>
    </Card.Footer>
  </AppCard>
)
