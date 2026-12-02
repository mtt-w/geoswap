import type { Place } from '@/lib/geocode/types'

// Where a reading's location lookup stands, as the Convert page shows it.
export type ReadingLocation =
  | { status: 'loading' }
  | { status: 'found'; place: Place }
  | { status: 'none' }
  | { status: 'limit'; resetsAt: string | null }
  | { status: 'unavailable' }
  // A free account: the row is shown as a Pro feature and nothing is looked up.
  | { status: 'locked' }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isPlace = (value: unknown): value is Place =>
  isRecord(value) && typeof value.label === 'string' && value.label !== ''

// Reads a /api/reverse-geocode response. Anything unexpected is unavailable:
// the lookup is an extra and must never break the conversion.
export function readingLocationFrom(
  status: number,
  body: unknown
): ReadingLocation {
  if (status === 200 && isRecord(body)) {
    if (body.place === null) return { status: 'none' }
    if (isPlace(body.place)) return { status: 'found', place: body.place }
  }

  if (status === 429) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : {}
    return {
      status: 'limit',
      resetsAt: typeof error.resetsAt === 'string' ? error.resetsAt : null
    }
  }

  return { status: 'unavailable' }
}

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

// The lookup URL for a reading's decimal coordinate, rounded to 6 places
// (about 0.1 m) so the same point always asks the same URL and the browser
// can reuse its cached answer.
export const readingLocationUrl = (lat: number, lng: number) =>
  `/api/reverse-geocode?lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`

export type LocationUrlFor = (lat: number, lng: number) => string

// The homepage preview's lookup URL. The coordinate leaves the browser
// already rounded to the preview's ~1.1 km grid, and carries the token the
// homepage loader issued.
export const previewLocationUrlFor =
  (token: string): LocationUrlFor =>
  (lat, lng) =>
    `/api/reverse-geocode/preview?lat=${lat.toFixed(2)}&lon=${lng.toFixed(2)}&t=${encodeURIComponent(token)}`
