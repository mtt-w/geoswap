import type { DisputedArea } from '@geoswap/core/country'

// A reading's country, sea or ocean, worked out on the device. 'loading'
// until the country module has loaded.
export type ReadingCountry =
  | { label: string; disputed: DisputedArea | null }
  | 'loading'

export type LocationRowContent =
  // Something to copy, with an optional disputed-area badge.
  | {
      kind: 'copy'
      value: string
      disputed: DisputedArea | null
    }
  // Nothing to copy yet.
  | { kind: 'note'; note: string }

// What a reading's Location row shows: the country, sea or ocean once loaded,
// 'Looking up…' while the module loads, or null if nothing could be found.
export function locationRowContent(
  country: ReadingCountry | undefined
): LocationRowContent | null {
  if (country && country !== 'loading') {
    return {
      kind: 'copy',
      value: country.label,
      disputed: country.disputed
    }
  }

  return country === 'loading' ? { kind: 'note', note: 'Looking up…' } : null
}

// What a reading's header says: a demo point's own name, else the country, sea
// or ocean, else the reading's letter.
export function readingHeading(
  reading: { named?: boolean; place: string },
  country: ReadingCountry | undefined
): string {
  if (reading.named) return reading.place
  if (country && country !== 'loading') return country.label
  return reading.place
}
