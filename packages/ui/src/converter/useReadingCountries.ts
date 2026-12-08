import { useEffect, useMemo, useState } from 'react'

import type { ReadingCountry } from './readingLocation'
import type { HeroReading } from './readings'

type CountryModule = typeof import('@geoswap/core/country')

// The module carries about 330 KB gzipped of borders and layers, so it
// loads on first use, once per page.
let loading: Promise<CountryModule> | undefined
let loaded: CountryModule | undefined

const loadCountryModule = () =>
  (loading ??= import('@geoswap/core/country').then((module) => {
    loaded = module
    return module
  }))

type Letter = HeroReading['letter']

// Each reading's country, sea or ocean (the Low location level), worked out
// on the device: no request and no quota. 'loading' until the module has
// loaded, which on the server is always.
export function useReadingCountries(
  readings: Pick<HeroReading, 'letter' | 'lat' | 'lng'>[]
): Partial<Record<Letter, ReadingCountry>> {
  const [module, setModule] = useState(() => loaded)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (module) return
    let cancelled = false
    loadCountryModule().then(
      (loadedModule) => {
        if (!cancelled) setModule(loadedModule)
      },
      () => {
        if (!cancelled) setFailed(true)
      }
    )
    return () => {
      cancelled = true
    }
  }, [module])

  // The readings as a string, so lookups rerun only when they change.
  const key = JSON.stringify(
    readings.map(({ letter, lat, lng }) => [letter, lat, lng])
  )

  return useMemo(() => {
    // Without the module (it failed to load), the row is left out.
    if (failed) return {}
    const points = JSON.parse(key) as Array<[Letter, number, number]>
    return Object.fromEntries(
      points.flatMap(([letter, lat, lng]): Array<[Letter, ReadingCountry]> => {
        if (!module) return [[letter, 'loading']]
        const answer = module.lookupCountry(lat, lng)
        return answer
          ? [
              [
                letter,
                {
                  label: module.countryLabel(answer),
                  disputed: answer.kind === 'country' ? answer.disputed : null
                }
              ]
            ]
          : []
      })
    )
  }, [failed, key, module])
}
