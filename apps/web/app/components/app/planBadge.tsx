import type { Tier } from '@/lib/entitlements.server'
import { Badge, type BadgeProps } from '@chakra-ui/react'

export const tierLabels: Record<Tier, string> = {
  free: 'Free',
  pro: 'Pro',
  team: 'Team'
}

// Pro keeps the landing page's gold accent; Team uses the brand blue.
const tierPalettes = {
  free: 'gray',
  pro: 'yellow',
  team: 'blue'
} satisfies Record<Tier, BadgeProps['colorPalette']>

export const PlanBadge = ({ tier, ...rest }: BadgeProps & { tier: Tier }) => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
    colorPalette={tierPalettes[tier]}
    size='sm'
    variant='subtle'
    {...rest}
  >
    {tierLabels[tier]}
  </Badge>
)
