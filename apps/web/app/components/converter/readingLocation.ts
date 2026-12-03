import type { Place } from '@/lib/geocode/types'
import type { ReadingLocation } from '@geoswap/ui/converter'

export {
  readingLocationNote,
  type ReadingLocation
} from '@geoswap/ui/converter'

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
