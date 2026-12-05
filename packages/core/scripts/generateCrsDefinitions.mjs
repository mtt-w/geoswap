// Generates the curated projected coordinate systems in
// src/projections/crsDefinitions.ts and their reference points in
// src/projections/crsReferencePoints.ts, from a local PROJ install
// (QGIS ships one with the EPSG database and its grid files).
//
//   node packages/core/scripts/generateCrsDefinitions.mjs "C:/Program Files/QGIS 3.44.6"
//
// The argument is a folder holding bin/projinfo and bin/cs2cs, and
// share/proj. Run `npm run format` afterwards.
//
// proj4js can't read PROJ's grid-shift files, so each system's datum shift is
// the most accurate Helmert (or geocentric translation) PROJ offers for its
// area, written as +towgs84. Its EPSG accuracy is kept for display. Each
// system gets one reference point in its area, projected twice by PROJ:
// with the same definition (proj4js must agree to the millimetre), and with
// PROJ's best transform, grids included (how far the Helmert is from it).

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The curated systems, by EPSG code, with a short region for the picker:
// each country's official national grid (or grids, where a country is split
// into zones), the state plane zones of the larger US metros, and the UTM or
// MGA zones that large countries publish data in on their own datum.
// Left out: UPS (#40), south-oriented grids such as South Africa's Lo
// systems (westing, southing), and grids in units other than metres or feet.
const systems = [
  // World and poles
  [3857, 'World'],
  [3395, 'World'],
  [8857, 'World'],
  [6933, 'World'],
  [3413, 'Arctic'],
  [3031, 'Antarctica'],
  // Europe
  [3035, 'Europe'],
  [3034, 'Europe'],
  [25830, 'Europe'],
  [25831, 'Europe'],
  [25832, 'Europe'],
  [25833, 'Europe'],
  [25834, 'Europe'],
  [25835, 'Europe'],
  [27700, 'United Kingdom'],
  [29903, 'Ireland'],
  [2157, 'Ireland'],
  [2154, 'France'],
  [31370, 'Belgium'],
  [3812, 'Belgium'],
  [28992, 'Netherlands'],
  [2169, 'Luxembourg'],
  [2056, 'Switzerland'],
  [31467, 'Germany'],
  [31468, 'Germany'],
  [3416, 'Austria'],
  [31287, 'Austria'],
  [31254, 'Austria'],
  [31255, 'Austria'],
  [31256, 'Austria'],
  [3006, 'Sweden'],
  [3067, 'Finland'],
  [2180, 'Poland'],
  [2176, 'Poland'],
  [2177, 'Poland'],
  [2178, 'Poland'],
  [2179, 'Poland'],
  [5514, 'Czechia and Slovakia'],
  [23700, 'Hungary'],
  [3794, 'Slovenia'],
  [3765, 'Croatia'],
  [3844, 'Romania'],
  [7801, 'Bulgaria'],
  [3763, 'Portugal'],
  [6707, 'Italy'],
  [6708, 'Italy'],
  [3003, 'Italy'],
  [3004, 'Italy'],
  [2100, 'Greece'],
  [3301, 'Estonia'],
  [3059, 'Latvia'],
  [3346, 'Lithuania'],
  [3057, 'Iceland'],
  // North America
  [5070, 'United States'],
  [3338, 'Alaska'],
  [26910, 'United States and Canada'],
  [26911, 'United States and Canada'],
  [26912, 'United States and Canada'],
  [26913, 'United States and Canada'],
  [26914, 'United States and Canada'],
  [26915, 'United States and Canada'],
  [26916, 'United States and Canada'],
  [26917, 'United States and Canada'],
  [26918, 'United States and Canada'],
  [26919, 'United States and Canada'],
  [2263, 'New York'],
  [2262, 'New York'],
  [3424, 'New Jersey'],
  [2249, 'Massachusetts'],
  [2272, 'Pennsylvania'],
  [2248, 'Maryland'],
  [2283, 'Virginia'],
  [2264, 'North Carolina'],
  [2240, 'Georgia'],
  [2236, 'Florida'],
  [2237, 'Florida'],
  [2274, 'Tennessee'],
  [3734, 'Ohio'],
  [3735, 'Ohio'],
  [2253, 'Michigan'],
  [2965, 'Indiana'],
  [3435, 'Illinois'],
  [3452, 'Louisiana'],
  [2276, 'Texas'],
  [2277, 'Texas'],
  [2278, 'Texas'],
  [2232, 'Colorado'],
  [3566, 'Utah'],
  [2223, 'Arizona'],
  [3421, 'Nevada'],
  [2226, 'California'],
  [2227, 'California'],
  [2229, 'California'],
  [2230, 'California'],
  [2913, 'Oregon'],
  [2285, 'Washington'],
  [2286, 'Washington'],
  [3759, 'Hawaii'],
  [3978, 'Canada'],
  [3347, 'Canada'],
  [3005, 'British Columbia'],
  [32188, 'Quebec'],
  [32190, 'Ontario'],
  [6372, 'Mexico'],
  // South America
  [5880, 'Brazil'],
  [31981, 'Brazil'],
  [31982, 'Brazil'],
  [31983, 'Brazil'],
  [31984, 'Brazil'],
  [31985, 'Brazil'],
  [5347, 'Argentina'],
  [5348, 'Argentina'],
  [5361, 'Chile'],
  [5362, 'Chile'],
  [9377, 'Colombia'],
  [3116, 'Colombia'],
  // Africa
  [22992, 'Egypt'],
  [26191, 'Morocco'],
  [30791, 'Algeria'],
  [22391, 'Tunisia'],
  [26331, 'Nigeria'],
  [26332, 'Nigeria'],
  [20137, 'Ethiopia'],
  [21037, 'Kenya and Tanzania'],
  // Asia and the Middle East
  [5254, 'Turkey'],
  [5255, 'Turkey'],
  [2039, 'Israel'],
  [2932, 'Qatar'],
  [7755, 'India'],
  [5235, 'Sri Lanka'],
  [4544, 'China'],
  [4545, 'China'],
  [4546, 'China'],
  [4547, 'China'],
  [4548, 'China'],
  [4549, 'China'],
  [2326, 'Hong Kong'],
  [3826, 'Taiwan'],
  [5179, 'South Korea'],
  [5185, 'South Korea'],
  [5186, 'South Korea'],
  [5187, 'South Korea'],
  [6670, 'Japan'],
  [6674, 'Japan'],
  [6675, 'Japan'],
  [6677, 'Japan'],
  [6680, 'Japan'],
  [3123, 'Philippines'],
  [3405, 'Vietnam'],
  [3414, 'Singapore'],
  [3375, 'Malaysia'],
  [3376, 'Malaysia'],
  // Oceania
  [3577, 'Australia'],
  [3112, 'Australia'],
  [7850, 'Australia'],
  [7854, 'Australia'],
  [7855, 'Australia'],
  [7856, 'Australia'],
  [28350, 'Australia'],
  [28354, 'Australia'],
  [28355, 'Australia'],
  [28356, 'Australia'],
  [2193, 'New Zealand']
]

const projRoot = process.argv[2]
if (!projRoot) {
  console.error('Pass the folder holding bin/projinfo and share/proj.')
  process.exit(1)
}

const exe = (name) => {
  const file = path.join(projRoot, 'bin', name)
  return existsSync(`${file}.exe`) ? `${file}.exe` : file
}
const env = {
  ...process.env,
  PROJ_DATA: path.join(projRoot, 'share', 'proj'),
  PROJ_NETWORK: 'OFF'
}
const run = (name, args, input) =>
  execFileSync(exe(name), args, { env, input, encoding: 'utf8' }).trim()

const projinfo = (...args) => run('projinfo', [...args, '-q'])

const crsJson = (code) => JSON.parse(projinfo(`EPSG:${code}`, '-o', 'PROJJSON'))

// PROJ's own string for the system, without any datum shift.
const baseDefinition = (code) =>
  projinfo(`EPSG:${code}`, '-o', 'PROJ', '--single-line')
    .split(/\s+/)
    .filter(
      (token) =>
        token !== '+type=crs' &&
        !token.startsWith('+towgs84=') &&
        !(token.startsWith('+nadgrids=') && token !== '+nadgrids=@null')
    )
    .join(' ')

const param = (pipeline, name) => {
  const match = pipeline.match(new RegExp(`\\+${name}=(-?[\\d.e-]+)`))
  return match ? Number(match[1]) : 0
}

// The +towgs84 values for a Helmert or geocentric translation step, or null
// when the operation needs a grid or isn't one of those.
const towgs84For = (pipeline) => {
  if (/gridshift|\.tif|\.gsb|deformation|\+t_epoch|\+dt=/.test(pipeline)) {
    return null
  }
  if (
    /\+proj=noop/.test(pipeline) &&
    !/\+proj=(helmert|molodensky)/.test(pipeline)
  ) {
    return [0, 0, 0]
  }
  if (/\+proj=molodensky/.test(pipeline)) {
    return [param(pipeline, 'dx'), param(pipeline, 'dy'), param(pipeline, 'dz')]
  }
  if (!/\+proj=helmert/.test(pipeline)) return null
  const translation = ['x', 'y', 'z'].map((axis) => param(pipeline, axis))
  if (!/\+(rx|ry|rz|s)=/.test(pipeline)) return translation
  // +towgs84 uses the position vector convention; coordinate frame rotations
  // have the opposite sign.
  const sign = /\+convention=coordinate_frame/.test(pipeline) ? -1 : 1
  return [
    ...translation,
    ...['rx', 'ry', 'rz'].map((axis) => sign * param(pipeline, axis) || 0),
    param(pipeline, 's')
  ]
}

const bboxArg = ({
  west_longitude,
  south_latitude,
  east_longitude,
  north_latitude
}) => `${west_longitude},${south_latitude},${east_longitude},${north_latitude}`

// Datums aligned with the ITRF, for which EPSG has no transformation to WGS
// 84 because the two agree to within about a metre. They're taken as WGS 84,
// with no stated accuracy.
const itrfAligned = new Map([
  [4490, 'CGCS2000'],
  [5360, 'SIRGAS-Chile 2002']
])

// The most accurate grid-free operation from the system's geographic CRS to
// WGS 84 over its area, in PROJ's order.
const datumShift = (baseCode, bbox) => {
  if (baseCode === 4326) return { towgs84: null, accuracy: 0, operation: null }
  if (itrfAligned.has(baseCode)) {
    return {
      towgs84: [0, 0, 0],
      accuracy: null,
      operation: `${itrfAligned.get(baseCode)} taken as WGS 84`
    }
  }
  const summary = run('projinfo', [
    '-s',
    `EPSG:${baseCode}`,
    '-t',
    'EPSG:4326',
    '--bbox',
    bboxArg(bbox),
    '--spatial-test',
    'intersects',
    '--grid-check',
    'none',
    '--summary'
  ])
  for (const line of summary.split('\n')) {
    const match = line.match(/^EPSG:(\d+), (.+?), (unknown accuracy|[\d.]+ m),/)
    if (!match) continue
    const pipeline = projinfo(
      `urn:ogc:def:coordinateOperation:EPSG::${match[1]}`,
      '-o',
      'PROJ',
      '--single-line'
    )
    const towgs84 = towgs84For(pipeline)
    if (!towgs84) continue
    return {
      towgs84,
      accuracy:
        match[3] === 'unknown accuracy' ? null : Number.parseFloat(match[3]),
      operation: `EPSG:${match[1]} ${match[2]}`
    }
  }
  throw new Error(`No grid-free datum shift for EPSG:${baseCode}`)
}

// The middle of the system's area, across the antimeridian where it wraps.
const centre = ({
  west_longitude,
  south_latitude,
  east_longitude,
  north_latitude
}) => {
  const east =
    east_longitude < west_longitude ? east_longitude + 360 : east_longitude
  let lng = (west_longitude + east) / 2
  if (lng > 180) lng -= 360
  const round = (value) => Math.round(value * 1e4) / 1e4
  return { lat: round((south_latitude + north_latitude) / 2), lng: round(lng) }
}

const units = (json) => {
  const unit = json.coordinate_system.axis[0].unit
  const name = typeof unit === 'string' ? unit : unit.name
  if (name === 'metre') return 'm'
  if (name === 'US survey foot') return 'ftUS'
  if (name === 'foot') return 'ft'
  throw new Error(`Unexpected unit ${name}`)
}

const cs2cs = (args, { lat, lng }) => {
  const [x, y] = run('cs2cs', ['-f', '%.4f', ...args], `${lng} ${lat}`)
    .split(/\s+/)
    .map(Number)
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error(`cs2cs failed for ${args.join(' ')}`)
  }
  return { x, y }
}

// PROJ's best transform, in easting, northing order whatever the EPSG axis
// order is.
const bestProjection = (code, json, point) => {
  const [first, second] = run(
    'cs2cs',
    ['-f', '%.4f', 'EPSG:4326', `EPSG:${code}`],
    `${point.lat} ${point.lng}`
  )
    .split(/\s+/)
    .map(Number)
  // By name: polar systems give both axes a direction of north.
  const northFirst = /^northing/i.test(json.coordinate_system.axis[0].name)
  return northFirst ? { x: second, y: first } : { x: first, y: second }
}

const definitions = []
const references = []

for (const [code, region] of systems) {
  const json = crsJson(code)
  if (json.type !== 'ProjectedCRS')
    throw new Error(`EPSG:${code} is not projected`)
  const bbox = json.bbox ?? json.usages?.[0]?.bbox
  const baseCode = json.base_crs.id?.code
  const shift = datumShift(baseCode, bbox)
  const tokens = baseDefinition(code).split(' ')
  if (shift.towgs84) {
    const at = tokens.findIndex((token) => token.startsWith('+units='))
    tokens.splice(at, 0, `+towgs84=${shift.towgs84.join(',')}`)
  }
  const proj4 = tokens.join(' ')
  const point = centre(bbox)
  const expected = cs2cs(
    ['+proj=longlat', '+datum=WGS84', '+to', ...tokens],
    point
  )
  const best = bestProjection(code, json, point)
  const offset = Math.hypot(best.x - expected.x, best.y - expected.y)
  const unit = units(json)

  definitions.push({
    code,
    name: json.name,
    region,
    units: unit,
    bounds: [
      bbox.west_longitude,
      bbox.south_latitude,
      bbox.east_longitude,
      bbox.north_latitude
    ],
    accuracy: shift.accuracy,
    proj4
  })
  references.push({ code, ...point, expected, best })
  console.log(
    `EPSG:${code} ${json.name} — ${shift.operation ?? 'WGS 84'}; ` +
      `Helmert vs best ${offset.toFixed(2)} ${unit}`
  )
}

// proj with no arguments prints its release, such as "Rel. 9.6.2, ...".
const projVersion = spawnSync(exe('proj'), [], { env, encoding: 'utf8' })
  .stderr.split('\n')[0]
  .trim()

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(here, '..', 'src', 'projections')
const header = `// Generated by packages/core/scripts/generateCrsDefinitions.mjs from PROJ
// ${projVersion}. Don't edit by hand: add a
// system to the script's list and run it again.
`

writeFileSync(
  path.join(out, 'crsDefinitions.ts'),
  `${header}
import type { CrsDefinition } from './types'

export const crsDefinitions = ${JSON.stringify(definitions, null, 2)} as const satisfies readonly CrsDefinition[]
`
)

writeFileSync(
  path.join(out, 'crsReferencePoints.ts'),
  `${header}
// One point in each system's area. expected is PROJ with the same definition;
// best is PROJ's most accurate transform, using grid files where they exist.
export const crsReferencePoints = ${JSON.stringify(references, null, 2)}
`
)
