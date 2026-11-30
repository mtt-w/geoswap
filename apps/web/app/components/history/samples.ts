import { liveFeed, type LiveFeedItem } from '@/components/landing/data'

export const historySources = ['Web', 'Extension'] as const
export type HistorySource = (typeof historySources)[number]

export const historyDays = ['Today', 'Yesterday', 'Earlier this week'] as const
export type HistoryDay = (typeof historyDays)[number]

export interface HistorySample extends LiveFeedItem {
  day: HistoryDay
  savedAt: string
  source: HistorySource
}

const sampleDetails: Pick<HistorySample, 'day' | 'savedAt' | 'source'>[] = [
  { day: 'Today', savedAt: '2 min ago', source: 'Extension' },
  { day: 'Today', savedAt: '18 min ago', source: 'Web' },
  { day: 'Today', savedAt: '1 hr ago', source: 'Extension' },
  { day: 'Yesterday', savedAt: 'Yesterday', source: 'Web' },
  { day: 'Yesterday', savedAt: 'Yesterday', source: 'Extension' },
  { day: 'Earlier this week', savedAt: 'Mon', source: 'Web' }
]

// Illustrative lookups for the History preview. These are the homepage demo
// points, never the signed-in user's data.
export const historySamples: HistorySample[] = sampleDetails.map(
  (details, index) => ({ ...liveFeed[index], ...details })
)

export type HistoryFilter = 'All' | HistorySource

/**
 * The samples a source filter keeps, grouped by day in day order. Days with
 * nothing left are dropped.
 */
export const groupHistory = (samples: HistorySample[], filter: HistoryFilter) =>
  historyDays
    .map((day) => ({
      day,
      samples: samples.filter(
        (sample) =>
          sample.day === day && (filter === 'All' || sample.source === filter)
      )
    }))
    .filter((group) => group.samples.length > 0)
