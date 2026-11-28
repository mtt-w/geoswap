import type { Tier } from '@/lib/entitlements.server'
import type { IconType } from 'react-icons'
import {
  LuFileSpreadsheet,
  LuHistory,
  LuRepeat,
  LuUserRound
} from 'react-icons/lu'

export interface AppDestination {
  icon: IconType
  label: string
  // 'pro' destinations are visible to everyone but tagged for Free users.
  status?: 'comingSoon' | 'pro'
  to: string
}

export const appDestinations: AppDestination[] = [
  { icon: LuRepeat, label: 'Convert', to: '/convert' },
  {
    icon: LuFileSpreadsheet,
    label: 'Bulk conversion',
    status: 'pro',
    to: '/bulk'
  },
  { icon: LuHistory, label: 'History', status: 'comingSoon', to: '/history' },
  { icon: LuUserRound, label: 'Account', to: '/account' }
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
