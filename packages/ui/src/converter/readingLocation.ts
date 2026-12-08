import type { DisputedArea } from '@geoswap/core/country'

// Where a reading's place lookup (Medium, Pro) stands, as the converter
// shows it. Only the place's label is shown; the apps that look places up
// hold the rest.
export type ReadingLocation =
  | { status: 'loading' }
  | { status: 'found'; place: { label: string } }
  | { status: 'none' }
  | { status: 'limit'; resetsAt: string | null }
  | { status: 'unavailable' }

// A reading's country, sea or ocean (Low, everyone), worked out on the
// device. 'loading' until the country module has loaded.
export type ReadingCountry =
  | { label: string; disputed: DisputedArea | null }
  | 'loading'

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
  }
}

export type LocationRowContent =
  // Something to copy, with what to show beside it.
  | {
      kind: 'copy'
      value: string
      // Still looking up a more precise place.
      muted: boolean
      // Why the place isn't shown ('Location limit reached').
      note: string | null
      disputed: DisputedArea | null
      // Show the Pro badge: a higher level is available on Pro.
      upsell: boolean
    }
  // Nothing to copy yet.
  | { kind: 'note'; note: string }

// What a reading's Location row shows. The place (Medium) when there is
// one; otherwise the country, sea or ocean (Low), so a level above Low
// with no answer falls back to Low. Null when there is nothing to show.
export function locationRowContent(
  location: ReadingLocation | undefined,
  country: ReadingCountry | undefined,
  { upsell }: { upsell: boolean }
): LocationRowContent | null {
  const low = country && country !== 'loading' ? country : null
  const copy = (
    value: string,
    rest: Partial<Omit<Extract<LocationRowContent, { kind: 'copy' }>, 'kind'>>
  ): LocationRowContent => ({
    kind: 'copy',
    value,
    muted: false,
    note: null,
    disputed: low?.disputed ?? null,
    upsell: false,
    ...rest
  })

  if (location?.status === 'found') return copy(location.place.label, {})

  if (!location) {
    if (low) return copy(low.label, { upsell })
    return country === 'loading' ? { kind: 'note', note: 'Looking up…' } : null
  }

  if (!low) return { kind: 'note', note: readingLocationNote(location) }

  switch (location.status) {
    case 'loading':
      return copy(low.label, { muted: true })
    case 'none':
      return copy(low.label, {})
    case 'limit':
    case 'unavailable':
      return copy(low.label, { note: readingLocationNote(location) })
  }
}

// What a reading's header says: a demo point's own name, else the place,
// else the country, sea or ocean, else the reading's letter.
export function readingHeading(
  reading: { named?: boolean; place: string },
  location: ReadingLocation | undefined,
  country: ReadingCountry | undefined
): string {
  if (reading.named) return reading.place
  if (location?.status === 'found') return location.place.label
  if (country && country !== 'loading') return country.label
  return reading.place
}
