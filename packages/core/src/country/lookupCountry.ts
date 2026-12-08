import { feature, isIn, iso1A2Code } from '@rapideditor/country-coder'

import {
  KM_PER_DEGREE,
  MAX_NEIGHBOURS,
  NEAR_BORDER_KM,
  NEAR_BORDER_PROBES
} from './constants'
import coastalGrid from './data/coastalGrid.json'
import disputedData from './data/disputed.json'
import seasData from './data/seas.json'
import { disputedAreas } from './disputedTable'
import { createPolygonLayer, createRunGrid, type PolygonData } from './layers'
import { shortCountryName } from './names'
import type { CountryAnswer, CountryRef, DisputedArea } from './types'

interface DisputedPolygon extends PolygonData {
  name: string
  claim: string
  // Shown in place of country-coder's country (Crimea shows Ukraine).
  country?: string
}

interface SeaPolygon extends PolygonData {
  name: string
}

const coastalZone = createRunGrid(coastalGrid)
const disputedLayer = createPolygonLayer(disputedData as DisputedPolygon[])
const seaLayer = createPolygonLayer(seasData as SeaPolygon[])

// country-coder puts Crimea in Russia, and draws it larger than Natural
// Earth does (it takes in the Sivash lagoon). Russian claims aren't shown,
// so all of country-coder's Crimea (Q7835) shows Ukraine, with the claim
// from the reviewed table.
const crimea = disputedAreas.find((entry) => entry.ne === 'Crimea')!
const crimeaDisputed: DisputedArea = { name: 'Crimea', claim: crimea.claim }

const countryRef = (code: string): CountryRef => ({
  code,
  name:
    shortCountryName({
      country: feature(code)?.properties.nameEn ?? null,
      countryCode: code
    }) ?? code
})

interface Located {
  ref: CountryRef
  disputed: DisputedArea | null
}

// The country at a point, or null when it's out at sea. country-coder draws
// its borders well out to sea, so the coastal grid decides first whether
// to believe it.
function countryAt(lat: number, lon: number): Located | null {
  if (!coastalZone.contains(lat, lon)) return null

  const area = disputedLayer.find(lat, lon)
  const disputed = area ? { name: area.name, claim: area.claim } : null
  if (area?.country) return { ref: countryRef(area.country), disputed }

  // The deepest feature can be a part without a code ("Contiguous United
  // States"), so ask for the code first.
  const code = iso1A2Code([lon, lat], { level: 'territory' })
  if (code === 'RU' && isIn([lon, lat], 'Q7835')) {
    return { ref: countryRef(crimea.country!), disputed: crimeaDisputed }
  }
  if (code) return { ref: countryRef(code), disputed }

  // A few places have a name and no code (Northern Cyprus); a few disputed
  // islands have neither in country-coder (the Spratly Islands).
  const unnamed = feature([lon, lat])
  if (
    unnamed &&
    (unnamed.properties.level === 'country' ||
      unnamed.properties.level === 'territory')
  ) {
    return { ref: { code: null, name: unnamed.properties.nameEn }, disputed }
  }
  return area ? { ref: { code: null, name: area.name }, disputed } : null
}

const keyOf = (ref: CountryRef) => ref.code ?? ref.name

// Other countries on two rings of probes around the point, most hits
// first. Near a border the answer can be the neighbour, so it is named too.
function neighboursOf(lat: number, lon: number, here: CountryRef) {
  const kx = KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180)
  // Too close to a pole for a ring of probes to mean anything.
  if (kx < 1) return []

  const hits = new Map<string, { ref: CountryRef; count: number }>()
  for (const radius of [NEAR_BORDER_KM / 2, NEAR_BORDER_KM]) {
    for (let i = 0; i < NEAR_BORDER_PROBES; i++) {
      const angle = (2 * Math.PI * i) / NEAR_BORDER_PROBES
      const probeLat = lat + (radius * Math.sin(angle)) / KM_PER_DEGREE
      const probeLon = wrapLongitude(lon + (radius * Math.cos(angle)) / kx)
      if (probeLat < -90 || probeLat > 90) continue
      const other = countryAt(probeLat, probeLon)
      if (!other || keyOf(other.ref) === keyOf(here)) continue
      const hit = hits.get(keyOf(other.ref))
      if (hit) hit.count++
      else hits.set(keyOf(other.ref), { ref: other.ref, count: 1 })
    }
  }

  return [...hits.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_NEIGHBOURS)
    .map(({ ref }) => ref)
}

const wrapLongitude = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180

// The country, sea or ocean a coordinate falls in, worked out on the
// device. Null for a point that isn't a coordinate. Never throws.
export function lookupCountry(lat: number, lon: number): CountryAnswer | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90) return null
  const longitude = wrapLongitude(lon)

  const here = countryAt(lat, longitude)
  if (!here) {
    return { kind: 'water', name: seaLayer.find(lat, longitude)?.name ?? null }
  }

  return {
    kind: 'country',
    ...here.ref,
    neighbours: neighboursOf(lat, longitude, here.ref),
    disputed: here.disputed
  }
}
