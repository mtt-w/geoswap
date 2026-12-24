# geoswap

[![npm version](https://img.shields.io/npm/v/geoswap)](https://www.npmjs.com/package/geoswap)
[![CI](https://img.shields.io/github/actions/workflow/status/mtt-w/geoswap/ci.yml?branch=main&label=CI)](https://github.com/mtt-w/geoswap/actions/workflows/ci.yml)
[![TypeScript types](https://img.shields.io/npm/types/geoswap)](https://www.npmjs.com/package/geoswap)
[![Node.js version](https://img.shields.io/node/v/geoswap)](https://www.npmjs.com/package/geoswap)
[![MIT license](https://img.shields.io/npm/l/geoswap)](https://github.com/mtt-w/geoswap/blob/main/packages/core/LICENSE)

[Live demo](https://geoswap.io) · [GitHub](https://github.com/mtt-w/geoswap)

Universal geographic coordinate parser, converter, map projections, offline country lookup, bulk file converter, and reverse geocoding adapter.

## Installation

```bash
npm install geoswap
```

ESM only. Needs Node.js 20 or later, and also works in browsers and edge runtimes such as Cloudflare Workers.

## Subpaths

- `geoswap` — Universal parser & converter (`parseUniversal`, `convertCoordinate`, `detectFormat`, precision presets, display helpers)
- `geoswap/projections` — Curated projected CRS lookup and `proj4` coordinate transformation (`toProjected`, `crsDefinitions`, `findCrs`, `crsShortName`, `isInCrsBounds`)
- `geoswap/projections/definitions` — Metadata and EPSG helpers without loading `proj4`
- `geoswap/country` — Offline country, sea, and ocean lookup (`lookupCountry`, `countryLabel`, `shortCountryName`)
- `geoswap/country/names` — Short English country name formatting without loading boundary data
- `geoswap/bulk` — Runtime-agnostic CSV, TXT, and GeoJSON bulk coordinate conversion (`convertBulk`, `parseInput`, `convertRows`, `filterErrorRows`, `toCsv`, `toGeoJson`)
- `geoswap/geocode` — Provider-agnostic reverse geocoding interface (`ReverseGeocoder`) with built-in BigDataCloud adapter (`createBigDataCloudGeocoder`)

**Bundle size:** the heavy modules load only from their own subpaths: `proj4` in `geoswap/projections`, `@rapideditor/country-coder` and boundary data in `geoswap/country`, and `papaparse` in `geoswap/bulk`. Import only `geoswap` and they stay out of your frontend bundle. They're still regular dependencies, so npm installs them in `node_modules` either way.

## Universal Coordinate Parsing (`geoswap`)

### Supported formats

- Decimal Degrees (`DD`): signed pairs, degree symbols, compass directions, optional altitude (`40.446, -79.982`, `40.446° N 79.982° W 250 m`)
- Degrees Decimal Minutes (`DDM`) & Packed DDM (`DDM_PACKED`)
- Degrees Minutes Seconds (`DMS`) & Packed DMS (`DMS_PACKED`)
- `geo:` URIs with optional altitude and Google Maps or Apple Maps links with an embedded coordinate pair. These are read offline as latitude-first DD.
- Labeled latitude/longitude (`lat: 40.446, lng: -79.982`, JSON objects, `lat=40.446&lon=-79.982` query strings) — key names fix axis order so labeled inputs are never ambiguous
- `UTM`, `MGRS`, and `USNG` (including `UPS` and polar MGRS zones `A`, `B`, `Y`, `Z` north of 84°N and south of 80°S)
- `Maidenhead` locator
- `ECEF` (Earth-Centered, Earth-Fixed X, Y, Z in metres)
- `Geohash`
- `PlusCode` (Open Location Code; full codes only)
- `GARS` (Global Area Reference System)
- `GEOREF` (World Geographic Reference System)
- `GeoJSON` Point (`Point` geometry or `Feature<Point>`)
- `WKT` Point (`POINT(lng lat)` / `POINT Z (lng lat alt)`)

### Parse to all formats & resolve ambiguity

`parseUniversal` accepts Unicode coordinate punctuation, never throws on invalid strings, and returns both `lat,lng` and `lng,lat` interpretations when both orders of an unlabelled pair give distinct, valid locations. Use a semicolon between axes with decimal commas, as in `31,1342; 29,9794`. Three comma-separated numbers such as `40,-74,250` retain the third value as altitude in metres. For decimal commas with altitude, use `31,5; 29,5; 100m`. Unclear comma placement returns `AMBIGUOUS_FORMAT`.

Auto-detection prefers valid compact coordinates with two directions, such as `40N74W`, over a Geohash. Pass `{ overrideFormat: 'Geohash' }` to read the same string as a Geohash.

```ts
import { convertCoordinate, detectFormat, parseUniversal } from 'geoswap'

const result = parseUniversal('40.446, -79.982')

if ('error' in result) {
  console.error(result.error.code, result.error.message)
} else if ('interpretations' in result) {
  // Ambiguous order: both (lat, lng) and (lng, lat) are in valid ranges.
  const [latFirst, lngFirst] = result.interpretations
  console.log(latFirst.mgrs, lngFirst.mgrs)
} else {
  // Primary reading
  console.log(result.detectedFormat, result.utm, result.wkt)
}
```

Convert to a single format. The result has one `value`, or one for each reading when the order is ambiguous:

```ts
const mgrs = convertCoordinate('lat: 40.446, lng: -79.982', 'MGRS')
if ('value' in mgrs) console.log(mgrs.value) // '17T NE 86328 77758'

const detected = detectFormat('17T NE 86328 77758') // 'MGRS'
```

### UTM conventions

Both `11S 300891 3719717` and the easting-first layout `554577,4183342,10S` can refer to two locations. GeoSwap writes `N` and `S` as hemisphere letters, and both core APIs keep that reading at the top level. When `S` also gives a valid location in northern latitude band S, `parseUniversal` supplies a second conversion in `utmBandAlternative` and `convertCoordinate` supplies the alternative string in `utmBandAlternative.value`. Bulk conversion keeps the hemisphere reading. The `interpretations` pair remains specific to axis order.

### Precision options

Pass these as the second argument to `parseUniversal` or the third to `convertCoordinate`, for example `{ mgrs: 6 }`:

| Option             | Controls                                              | Default |
| ------------------ | ----------------------------------------------------- | ------- |
| `decimal`          | Decimal places for DD                                 | 6       |
| `ddm`              | Decimal places for DDM minutes                        | 3       |
| `dms`              | Decimal places for DMS seconds                        | 3       |
| `utm`              | Decimal places for UTM easting and northing           | 2       |
| `mgrs`             | MGRS and USNG digits: 2, 4, 6, 8 or 10                | 10      |
| `georef`           | GEOREF digits for both axes combined (4, 6 or 8)      | 8       |
| `geohash`          | Geohash length: 1 to 15                               | 10      |
| `plusCode`         | Plus Code length: 2, 4, 6, 8 or 10 to 15              | 10      |
| `maidenhead`       | Maidenhead length: 4, 6, 8, 10, 12 or 14              | 10      |
| `ecef`             | Decimal places for ECEF text from `convertCoordinate` | 2       |
| `padDecimals`      | Keep trailing zeros                                   | `false` |
| `preserveAltitude` | Keep the input's altitude in formats that support it  | `true`  |

GEOREF uses equal groups for longitude and latitude, in that order. Four digits give whole minutes, six give tenths and eight give hundredths.

For strict GEOREF input, pass `{ overrideFormat: 'GEOREF' }` to `parseUniversal`. Some strings with unsupported digit counts are also valid geohashes.

### Which point represents a grid cell?

When you enter an area reference, GeoSwap uses the point below for the map and conversions. Two tools may show different points in the same cell if one uses its center and the other uses a corner.

| Input                                          | Point GeoSwap uses                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| GARS, Maidenhead, Geohash, full Plus Code      | Cell center                                                                                |
| GEOREF with 4 digits (whole minutes)           | Cell center                                                                                |
| GEOREF with 6 or 8 digits (fractional minutes) | Southwest corner                                                                           |
| MGRS and USNG, including polar references      | Lower-left corner in the UTM or UPS grid, at the smallest easting and northing in the cell |
| UTM and UPS coordinates                        | The supplied easting and northing identify a point directly                                |

For example, GARS `391JL41` covers a five-minute cell. GeoSwap returns its center at **11.208333° N, 15.291667° E**. A tool using the southwest corner returns **11.166667° N, 15.250000° E**.

## Alternate Projections (`geoswap/projections`)

Project WGS 84 coordinates into curated national grids, State Plane zones, UTM/MGA zones, and polar projections:

```ts
import { crsShortName, findCrs, toProjected } from 'geoswap/projections'

const crs = findCrs(27700) // OSGB36 / British National Grid
if (crs) {
  console.log(crsShortName(crs)) // "British National Grid"
  console.log(toProjected(51.500729, -0.124625, crs, { precision: 2 }))
  // { status: 'projected', x: 530268.08, y: 179643.9, value: '530268.08, 179643.9' }
}
```

If you only need to list or filter EPSG definitions without loading `proj4`, import from `geoswap/projections/definitions`.

## Offline Country & Ocean Lookup (`geoswap/country`)

Determine which country (plus nearby border neighbours and disputed-area notes) or sea/ocean a coordinate falls in without network requests:

```ts
import { countryLabel, lookupCountry } from 'geoswap/country'

const answer = lookupCountry(40.446, -79.982)
if (answer) {
  console.log(countryLabel(answer)) // "United States"
}
```

## Bulk Conversion (`geoswap/bulk`)

Convert multi-row CSV (single column or separate latitude/longitude/altitude columns), plain-text coordinate lists, or GeoJSON `FeatureCollection` strings in Node or browser Web Workers:

```ts
import { convertBulk } from 'geoswap/bulk'

const input = 'name,location\nGiza,29.9792 31.1342\nLondon,51.5074 -0.1278\n'

const result = convertBulk(input, {
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  formats: ['DD_YX', 'DD_XY', 'MGRS', 'WKT'],
  order: 'yx',
  precision: 'medium',
  padDecimals: false,
  errorRows: 'all'
})

const csvText = result.toCsv()
const geojsonCollection = result.toGeoJson()
```

Pass `{ rowCap: ROW_CAP }` as the third argument to enforce a maximum input row count. Lower-level functions (`parseInput`, `readInputTable`, `sliceInputTable`, `mapInputTable`, `convertRows`, `filterErrorRows`, `toCsv`, `toGeoJson`) are also exported for streaming or preview workflows.

## Reverse Geocoding (`geoswap/geocode`)

Implement `ReverseGeocoder` for any provider or use the built-in BigDataCloud adapter with your own API key (sent in the `x-bdc-key` header, never query params):

```ts
import { createBigDataCloudGeocoder } from 'geoswap/geocode'

const geocoder = createBigDataCloudGeocoder(process.env.BIGDATACLOUD_API_KEY!)
const place = await geocoder.reverse({ lat: 30.0444, lng: 31.2357 })

if (place) {
  console.log(place.label) // e.g. "Bulaq Abu al Ila, Cairo, Egypt"
}
```

## Changelog

See [CHANGELOG.md](https://github.com/mtt-w/geoswap/blob/main/packages/core/CHANGELOG.md).

## License

MIT
