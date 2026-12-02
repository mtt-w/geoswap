import { useEffect, useState } from 'react'
import type { HeroReading } from '@/components/landing/heroConverterState'

import {
  readingLocationFrom,
  type LocationUrlFor,
  type ReadingLocation
} from './readingLocation'

type Letter = HeroReading['letter']

export type ReadingLocations = Partial<Record<Letter, ReadingLocation>>

const loading: ReadingLocation = { status: 'loading' }

// Looks up the place each reading falls in. Lookups run when the readings
// change (a submitted coordinate or a map pick), never per keystroke.
// `urlFor` picks the endpoint: the Pro lookup on Convert, the preview on the
// homepage. Without it nothing is requested, so free accounts on Convert,
// and the homepage with the preview off, make no requests.
export function useReadingLocations(
  readings: HeroReading[],
  urlFor: LocationUrlFor | undefined
): ReadingLocations {
  // The lookups as a string, so the effect reruns only when they change.
  const key = urlFor
    ? JSON.stringify(
        readings.map((reading): [Letter, string] => [
          reading.letter,
          urlFor(reading.lat, reading.lng)
        ])
      )
    : '[]'
  const [state, setState] = useState<{ key: string; found: ReadingLocations }>({
    key: '[]',
    found: {}
  })

  useEffect(() => {
    const lookups = JSON.parse(key) as Array<[Letter, string]>
    if (lookups.length === 0) return

    const controller = new AbortController()
    const settle = (letter: Letter, location: ReadingLocation) =>
      setState((current) => ({
        key,
        found: {
          ...(current.key === key ? current.found : {}),
          [letter]: location
        }
      }))

    for (const [letter, url] of lookups) {
      fetch(url, { signal: controller.signal })
        .then(async (response) =>
          settle(
            letter,
            readingLocationFrom(
              response.status,
              await response.json().catch(() => null)
            )
          )
        )
        .catch(() => {
          if (!controller.signal.aborted) {
            settle(letter, { status: 'unavailable' })
          }
        })
    }

    return () => controller.abort()
  }, [key])

  const found = state.key === key ? state.found : {}
  const letters = (JSON.parse(key) as Array<[Letter, string]>).map(
    ([letter]) => letter
  )

  return Object.fromEntries(
    letters.map((letter) => [letter, found[letter] ?? loading])
  )
}
