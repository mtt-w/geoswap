# geoswap

Universal geographic coordinate parser, converter, map projections, offline country lookup, bulk file converter, and reverse geocoding adapter.

## Installation

```bash
npm install geoswap
```

## Subpaths

- `geoswap` — Universal parser & converter (`parseUniversal`, `convertCoordinate`, `detectFormat`, precision presets, display helpers)
- `geoswap/projections` — Curated projected CRS lookup and `proj4` coordinate transformation (`toProjected`, `crsDefinitions`, `findCrs`, `crsShortName`, `isInCrsBounds`)
- `geoswap/projections/definitions` — Metadata and EPSG helpers without loading `proj4`
- `geoswap/country` — Offline country, sea, and ocean lookup (`lookupCountry`, `countryLabel`, `shortCountryName`)
- `geoswap/country/names` — Short English country name formatting without loading boundary data
- `geoswap/bulk` — Runtime-agnostic CSV, TXT, and GeoJSON bulk coordinate conversion (`convertBulk`, `parseInput`, `convertRows`, `filterErrorRows`, `toCsv`, `toGeoJson`)
- `geoswap/geocode` — Provider-agnostic reverse geocoding interface (`ReverseGeocoder`) with built-in BigDataCloud adapter (`createBigDataCloudGeocoder`)

Heavy optional modules (`proj4` in `geoswap/projections`, Natural Earth + country-coder boundaries in `geoswap/country`, `papaparse` in `geoswap/bulk`) live behind their own subpaths so importing `geoswap` stays lightweight.

## Universal Coordinate Parsing (`geoswap`)

### Supported formats

- Decimal Degrees (`DD`): signed pairs, degree symbols, compass directions, optional altitude (`40.446, -79.982`, `40.446° N 79.982° W 250 m`)
- Degrees Decimal Minutes (`DDM`) & Packed DDM (`DDM_PACKED`)
- Degrees Minutes Seconds (`DMS`) & Packed DMS (`DMS_PACKED`)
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

`parseUniversal` accepts Unicode coordinate punctuation, never throws on invalid strings, and returns both `lat,lng` and `lng,lat` interpretations when an unlabelled decimal pair is valid in both orders:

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
  // Single unambiguous reading
  console.log(result.detectedFormat, result.utm, result.wkt)
}
```

Convert directly to a single format string:

```ts
const mgrs = convertCoordinate('40.446, -79.982', 'MGRS', { mgrs: 10 })
const detected = detectFormat('17T NE 89138 47781') // 'MGRS'
```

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

## License

MIT
