import type { Tier } from '@/lib/entitlements.server'
import type { IconType } from 'react-icons'
import { LuFileSpreadsheet, LuHistory, LuRepeat } from 'react-icons/lu'
import { href } from 'react-router'

export interface AppDestination {
  // The sidebar section the destination sits under.
  group: AppDestinationGroup
  icon: IconType
  label: string
  // 'pro' destinations are visible to everyone but tagged for Free users.
  status?: 'comingSoon' | 'pro'
  to: string
}

export const appDestinationGroups = ['Tools', 'Library'] as const
export type AppDestinationGroup = (typeof appDestinationGroups)[number]

export const appDestinations: AppDestination[] = [
  {
    group: 'Tools',
    icon: LuRepeat,
    label: 'Convert',
    to: href('/app/convert')
  },
  {
    group: 'Tools',
    icon: LuFileSpreadsheet,
    label: 'Bulk conversion',
    status: 'pro',
    to: href('/app/bulk')
  },
  {
    group: 'Library',
    icon: LuHistory,
    label: 'History',
    status: 'comingSoon',
    to: href('/app/history')
  }
]

export type DestinationTag = 'comingSoon' | 'pro'

// The small status tag shown beside a destination in the sidebar.
export const destinationTag = (
  destination: AppDestination,
  tier?: Tier
): DestinationTag | null => {
  if (destination.status === 'comingSoon') return 'comingSoon'
  if (destination.status === 'pro' && tier === 'free') return 'pro'
  return null
}

const tagLabels: Record<DestinationTag, string> = {
  comingSoon: 'Coming soon',
  pro: 'Pro'
}

// Tooltip text for the collapsed sidebar rail, e.g. "History · Coming soon".
export const destinationTooltip = (
  destination: AppDestination,
  tier?: Tier
): string => {
  const tag = destinationTag(destination, tier)
  return tag ? `${destination.label} · ${tagLabels[tag]}` : destination.label
}
