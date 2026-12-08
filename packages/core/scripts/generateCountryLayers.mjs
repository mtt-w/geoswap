// Generates the data the offline country lookup reads, in
// src/country/data/, from Natural Earth (public domain):
//
//   coastalGrid.json  land and the sea within 12 nautical miles of it, as a
//                     0.1 degree grid stored as runs per row
//   seas.json         sea and ocean names, for points past that
//   disputed.json     the disputed areas in src/country/disputedTable.ts
//
//   node packages/core/scripts/generateCountryLayers.mjs
//
// It downloads about 20 MB into the system temp folder (kept between runs)
// and runs mapshaper through npx. The output is compact JSON, which
// .prettierignore leaves alone. Review disputedTable.ts when moving to a
// new Natural Earth release: the script stops if the two disagree.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { matchDisputedAreas } from '../src/country/disputedTable.ts'

const naturalEarth = 'v5.1.2'
const mapshaperVersion = '0.8.21'
// The 12 nautical mile territorial sea.
const nearshoreKm = 22.224
const cellDeg = 0.1
const kmPerDeg = 111.32

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(here, '../src/country/data')
const work = path.join(tmpdir(), `geoswap-country-layers-${naturalEarth}`)
mkdirSync(work, { recursive: true })
mkdirSync(dataDir, { recursive: true })

const download = async (name) => {
  const file = path.join(work, `${name}.geojson`)
  if (!existsSync(file)) {
    console.log(`Downloading ${name}`)
    const response = await fetch(
      `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${naturalEarth}/geojson/${name}.geojson`
    )
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
    writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  }
  return file
}

const mapshaper = (args) =>
  execFileSync('npx', ['--yes', `mapshaper@${mapshaperVersion}`, ...args], {
    stdio: ['ignore', 'ignore', 'inherit'],
    shell: process.platform === 'win32'
  })

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

// mapshaper writes a layer without attributes as bare geometry.
const geometriesOf = (json) =>
  json.type === 'FeatureCollection'
    ? json.features.map((feature) => feature.geometry)
    : json.type === 'GeometryCollection'
      ? json.geometries
      : [json]

// Flat [lon, lat, lon, lat, …] rings per polygon, rounded.
const polygonsOf = (geometry, decimals) => {
  const parts = !geometry
    ? []
    : geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : []
  const factor = 10 ** decimals
  const round = (n) => Math.round(n * factor) / factor
  return parts.map((rings) =>
    rings.map((ring) => ring.flatMap(([x, y]) => [round(x), round(y)]))
  )
}

const ringArea = (ring) => {
  let area = 0
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    area += (ring[j] - ring[i]) * (ring[j + 1] + ring[i + 1])
  }
  return Math.abs(area / 2)
}

// --- Coastal grid ------------------------------------------------------------

// The countries leave out some small islands, among them most of the
// Spratlys, so the minor islands and the disputed areas count as land too.
const countries = await download('ne_10m_admin_0_countries')
const minorIslands = await download('ne_10m_minor_islands')
const disputedSource = await download('ne_10m_admin_0_disputed_areas')
const land = path.join(work, 'land.geojson')
mapshaper([
  '-i',
  countries,
  minorIslands,
  disputedSource,
  'combine-files',
  '-merge-layers',
  'force',
  // Not dissolved: mapshaper's dissolve drops the smallest reefs. Each
  // polygon is filled on its own below instead.
  '-simplify',
  'dp',
  'interval=1000',
  'keep-shapes',
  '-o',
  land,
  'precision=0.0001'
])

const landPolygons = geometriesOf(readJson(land)).flatMap((geometry) =>
  polygonsOf(geometry, 4)
)
const segments = []
for (const rings of landPolygons) {
  for (const ring of rings) {
    for (let i = 0; i + 3 < ring.length; i += 2) {
      segments.push([ring[i], ring[i + 1], ring[i + 2], ring[i + 3]])
    }
  }
}

const cols = Math.round(360 / cellDeg)
const rows = Math.round(180 / cellDeg)
const near = new Uint8Array(rows * cols)
const rowOf = (lat) => Math.floor((lat + 90) / cellDeg)
const centreLat = (r) => -90 + (r + 0.5) * cellDeg
const centreLon = (c) => -180 + (c + 0.5) * cellDeg

// On land: even-odd crossings along each row's centre line, one polygon at
// a time, so a border two countries share is never counted twice.
for (const rings of landPolygons) {
  const crossingsByRow = new Map()
  for (const ring of rings) {
    for (let i = 0; i + 3 < ring.length; i += 2) {
      const [x1, y1, x2, y2] = [ring[i], ring[i + 1], ring[i + 2], ring[i + 3]]
      if (y1 === y2) continue
      const from = Math.max(0, rowOf(Math.min(y1, y2)))
      const to = Math.min(rows - 1, rowOf(Math.max(y1, y2)))
      for (let r = from; r <= to; r++) {
        const lat = centreLat(r)
        if (y1 > lat !== y2 > lat) {
          if (!crossingsByRow.has(r)) crossingsByRow.set(r, [])
          crossingsByRow.get(r).push(x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1))
        }
      }
    }
  }
  for (const [r, xs] of crossingsByRow) {
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const first = Math.max(0, Math.ceil((xs[i] + 180) / cellDeg - 0.5))
      const last = Math.min(
        cols - 1,
        Math.floor((xs[i + 1] + 180) / cellDeg - 0.5)
      )
      for (let c = first; c <= last; c++) near[r * cols + c] = 1
    }
  }
}

// Near land: every cell centre within nearshoreKm of a coastline segment,
// wrapping across the antimeridian.
for (const [x1, y1, x2, y2] of segments) {
  const pad = nearshoreKm / kmPerDeg
  const from = Math.max(0, rowOf(Math.min(y1, y2) - pad))
  const to = Math.min(rows - 1, rowOf(Math.max(y1, y2) + pad))
  for (let r = from; r <= to; r++) {
    const lat = centreLat(r)
    const kx = kmPerDeg * Math.cos((lat * Math.PI) / 180)
    const dLon = Math.min(180, nearshoreKm / Math.max(kx, 1e-6))
    const c0 = Math.floor((Math.min(x1, x2) - dLon + 180) / cellDeg)
    const c1 = Math.floor((Math.max(x1, x2) + dLon + 180) / cellDeg)
    for (let c = c0; c <= Math.min(c1, c0 + cols - 1); c++) {
      const wrapped = ((c % cols) + cols) % cols
      if (near[r * cols + wrapped]) continue
      const lon = centreLon(c)
      const ax = (x1 - lon) * kx
      const ay = (y1 - lat) * kmPerDeg
      const bx = (x2 - lon) * kx
      const by = (y2 - lat) * kmPerDeg
      const dx = bx - ax
      const dy = by - ay
      const length2 = dx * dx + dy * dy
      const t =
        length2 === 0
          ? 0
          : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length2))
      if (Math.hypot(ax + t * dx, ay + t * dy) <= nearshoreKm) {
        near[r * cols + wrapped] = 1
      }
    }
  }
}

// Each row as the gaps between the columns where it flips, starting outside.
const gridRows = []
for (let r = 0; r < rows; r++) {
  const gaps = []
  let inside = 0
  let last = 0
  for (let c = 0; c < cols; c++) {
    if (near[r * cols + c] !== inside) {
      gaps.push(c - last)
      last = c
      inside = near[r * cols + c]
    }
  }
  gridRows.push(gaps)
}
writeFileSync(
  path.join(dataDir, 'coastalGrid.json'),
  JSON.stringify({ cellDeg, rows: gridRows })
)

// --- Seas ----------------------------------------------------------------------

const marine = await download('ne_10m_geography_marine_polys')
const seasFile = path.join(work, 'seas.geojson')
// Only points more than 12 nautical miles out read this layer, so its
// coastlines can be coarse.
mapshaper([
  '-i',
  marine,
  '-simplify',
  'dp',
  'interval=20000',
  'keep-shapes',
  '-o',
  seasFile,
  'precision=0.01'
])

const titleCase = (text) =>
  text === text.toUpperCase()
    ? text.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
    : text

const seas = []
for (const feature of readJson(seasFile).features) {
  const p = feature.properties
  // `name` is the fuller English name ("North Atlantic Ocean", where
  // `name_en` says "Atlantic Ocean").
  const name = p.name ?? p.name_en ?? p.namealt
  if (!name) continue
  for (const rings of polygonsOf(feature.geometry, 2)) {
    seas.push({ name: titleCase(name.trim()), rings })
  }
}
// Smaller seas first, so a bay inside a sea names the bay.
seas.sort((a, b) => ringArea(a.rings[0]) - ringArea(b.rings[0]))
writeFileSync(path.join(dataDir, 'seas.json'), JSON.stringify(seas))

// --- Disputed areas --------------------------------------------------------

const disputedFile = path.join(work, 'disputed.geojson')
mapshaper([
  '-i',
  disputedSource,
  '-simplify',
  'dp',
  'interval=500',
  'keep-shapes',
  '-o',
  disputedFile,
  'precision=0.001'
])

const disputedFeatures = readJson(disputedFile).features
const matched = matchDisputedAreas(
  disputedFeatures.map((feature) => ({
    name: feature.properties.BRK_NAME.replace(/^﻿/, '').trim(),
    note: feature.properties.NOTE_BRK ?? null
  }))
)
const disputed = matched.flatMap(({ index, entry }) =>
  polygonsOf(disputedFeatures[index].geometry, 3).map((rings) => ({
    name: entry.name ?? entry.ne,
    claim: entry.claim,
    ...(entry.country ? { country: entry.country } : {}),
    rings
  }))
)
writeFileSync(path.join(dataDir, 'disputed.json'), JSON.stringify(disputed))

console.log(
  `Wrote ${gridRows.length} grid rows, ${seas.length} sea polygons and ${disputed.length} disputed polygons to ${dataDir}`
)
