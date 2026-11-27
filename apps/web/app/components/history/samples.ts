import { liveFeed, type LiveFeedItem } from '@/components/landing/data'

export interface HistorySample extends LiveFeedItem {
  savedAt: string
  source: 'Web' | 'Extension'
}

const sampleDetails: Pick<HistorySample, 'savedAt' | 'source'>[] = [
  { savedAt: '2 min ago', source: 'Extension' },
  { savedAt: '18 min ago', source: 'Web' },
  { savedAt: '1 hr ago', source: 'Extension' },
  { savedAt: 'Yesterday', source: 'Web' },
  { savedAt: 'Yesterday', source: 'Extension' },
  { savedAt: 'Mon', source: 'Web' }
]

// Illustrative lookups for the History preview. These are the homepage demo
// points, never the signed-in user's data.
export const historySamples: HistorySample[] = sampleDetails.map(
  (details, index) => ({ ...liveFeed[index], ...details })
)
