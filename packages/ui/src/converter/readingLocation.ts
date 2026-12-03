// Where a reading's location lookup stands, as the converter shows it. Only
// the place's label is shown; the apps that look places up hold the rest.
export type ReadingLocation =
  | { status: 'loading' }
  | { status: 'found'; place: { label: string } }
  | { status: 'none' }
  | { status: 'limit'; resetsAt: string | null }
  | { status: 'unavailable' }
  // A free account: the row is shown as a Pro feature and nothing is looked up.
  | { status: 'locked' }

const resetDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC'
})

// What the Location row says when there is no place to copy.
export function readingLocationNote(location: ReadingLocation): string {
  switch (location.status) {
    case 'found':
      return location.place.label
    case 'loading':
      return 'Looking up…'
    case 'none':
      return 'No named place'
    case 'limit': {
      const resets = location.resetsAt ? new Date(location.resetsAt) : null
      return resets && !Number.isNaN(resets.getTime())
        ? `Location limit reached, resets ${resetDate.format(resets)}`
        : 'Location limit reached'
    }
    case 'unavailable':
      return 'Location unavailable'
    case 'locked':
      return 'Available on Pro'
  }
}
