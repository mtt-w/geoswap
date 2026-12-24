# GeoSwap

**Parse, convert, and project geographic coordinates in JavaScript and TypeScript.**

[![npm version](https://img.shields.io/npm/v/geoswap)](https://www.npmjs.com/package/geoswap)
[![CI](https://img.shields.io/github/actions/workflow/status/mtt-w/geoswap/ci.yml?branch=main&label=CI)](https://github.com/mtt-w/geoswap/actions/workflows/ci.yml)
[![Chrome Web Store version](https://img.shields.io/chrome-web-store/v/ndennffijihcboipmjfidbfdddejeadg?label=chrome)](https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg)
[![Firefox Add-ons version](https://img.shields.io/amo/v/geoswap?label=firefox)](https://addons.mozilla.org/en-US/firefox/addon/geoswap/)
[![MIT license](https://img.shields.io/npm/l/geoswap)](LICENSE)

GeoSwap detects 16 coordinate formats automatically, surfaces both readings when axis order is ambiguous (`lat,lng` vs. `lng,lat`), and converts across geodetic, grid, geocentric, and projected coordinate systems—for single points or bulk files.

> **Just want to convert coordinates?** Try the [web app](https://geoswap.io) or install the browser extension for [Chrome](https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg) or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/geoswap/).

- **16 formats, auto-detected** — geodetic, military/grid, geocentric, GeoJSON, and WKT.
- **Safe by default on ambiguous inputs** — returns both interpretations instead of guessing silently.
- **Tree-shakable subpaths** — pull in projections, offline country lookup, bulk file conversion, or geocoding only when you need them.
- **Runs anywhere** — pure ESM for Node.js 20+, browsers, and edge runtimes.

## Install

```bash
npm install geoswap
```

ESM only. Requires Node.js 20+ (also works in modern browsers and edge runtimes).

## Quick start

### Parse any format at once

Pass any supported string—DMS, MGRS, WKT, GeoJSON, Geohash, Plus Codes, ECEF, and more—without specifying the input format. `parseUniversal` detects it and returns every conversion in one object:

```ts
import { parseUniversal } from 'geoswap'

const point = parseUniversal(`40°26'46"N 79°58'56"W`)

if ('error' in point) {
  console.error(point.error.message)
} else if ('interpretations' in point) {
  // Ambiguous axis order (see below)
  console.log(point.interpretations)
} else {
  console.log(point.detectedFormat) // DMS
  console.log(point.decimal) // { lat: 40.446111, lng: -79.982222 }
  console.log(point.utm) // 17N 586309.93 4477770.44
  console.log(point.mgrs) // 17T NE 86309 77770
  console.log(point.geohash) // dppn5fyxxj
  console.log(point.plusCode) // 87G2C2W9+C4
  console.log(point.wkt) // POINT (-79.98222222222222 40.44611111111111)
  // ...plus DDM, packed DMS/DDM, USNG, Maidenhead, ECEF, GARS, GEOREF, and GeoJSON
}
```

### Convert to a single target format

`convertCoordinate` returns only the format you request:

```ts
import { convertCoordinate } from 'geoswap'

const mgrs = convertCoordinate('lat: 40.446, lng: -79.982', 'MGRS')

if ('value' in mgrs) {
  console.log(mgrs.value) // 17T NE 86328 77758
}
```

Pass precision options as the third argument, or as the second to `parseUniversal`:

```ts
const short = convertCoordinate('lat: 40.446, lng: -79.982', 'MGRS', {
  mgrs: 6
})

if ('value' in short) {
  console.log(short.value) // 17T NE 863 777
}
```

### Handle ambiguous axis order

`31.1342, 29.9794` is Alexandria read one way and the Great Pyramid of Giza read the other. When both axis orders are valid, GeoSwap returns both interpretations:

```ts
import { convertCoordinate } from 'geoswap'

const result = convertCoordinate('31.1342, 29.9794', 'MGRS')

if ('interpretations' in result) {
  for (const { order, value } of result.interpretations) {
    console.log(order, value)
  }
  // lat,lng 35R QQ 84092 48296
  // lng,lat 36R UU 19994 17967
}
```

## Supported formats

| Category                 | Formats                                                                                                    |
| :----------------------- | :--------------------------------------------------------------------------------------------------------- |
| **Geodetic**             | Decimal degrees (DD), degrees decimal minutes (DDM), degrees minutes seconds (DMS), packed DDM, packed DMS |
| **Grid & spatial index** | UTM (with UPS at the poles), MGRS, USNG, Maidenhead, Geohash, Plus Codes, GARS, GEOREF                     |
| **Geocentric**           | ECEF                                                                                                       |
| **Geometry**             | GeoJSON, WKT                                                                                               |

Grid references describe areas. See [which point represents a grid cell](packages/core/README.md#which-point-represents-a-grid-cell) for the center and corner conventions GeoSwap uses.

## Additional modules

Each optional feature lives under its own subpath export so unused datasets stay out of your bundle:

| Import                | Description                                                                   |
| :-------------------- | :---------------------------------------------------------------------------- |
| `geoswap/projections` | Project coordinates to 163 national grid, State Plane, and other EPSG systems |
| `geoswap/country`     | Offline country and ocean/sea lookup for any point                            |
| `geoswap/bulk`        | Fast batch conversion for CSV, TXT, and GeoJSON files                         |
| `geoswap/geocode`     | Place-name lookup using your own provider API key                             |

```ts
import { countryLabel, lookupCountry } from 'geoswap/country'
import { findCrs, toProjected } from 'geoswap/projections'

const country = lookupCountry(40.446, -79.982)
if (country) {
  console.log(countryLabel(country)) // United States
}

const britishGrid = findCrs(27700) // EPSG:27700 (British National Grid)
if (britishGrid) {
  const projected = toProjected(51.500729, -0.124625, britishGrid)
  if (projected.status === 'projected') {
    console.log(projected.value) // 530268.08, 179643.9
  }
}
```

### Convert a file

`convertBulk` adds a column to a CSV for each format you choose:

```ts
import { convertBulk } from 'geoswap/bulk'

const csv = 'name,location\nGiza,29.9792 31.1342\nLondon,51.5074 -0.1278\n'

const result = convertBulk(csv, {
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  formats: ['MGRS'],
  order: 'yx', // latitude first
  precision: 'medium',
  padDecimals: false,
  errorRows: 'all'
})

console.log(result.toCsv())
// name,location,latitude,longitude,interpretation,status,error,MGRS
// Giza,29.9792 31.1342,29.9792,31.1342,yx,ok,,36R UU 19994 17945
// London,51.5074 -0.1278,51.5074,-0.1278,yx,ok,,30U XC 99316 10163
```

## Documentation

- **[Package API reference](packages/core/README.md)** — every module, with options and examples
- **[Changelog](packages/core/CHANGELOG.md)** — release history and breaking changes

## Contributing & repository layout

This monorepo contains the `geoswap` npm package, the [geoswap.io](https://geoswap.io) web app, and the Chrome/Firefox browser extensions.

- Local setup and pull requests: [CONTRIBUTING.md](docs/CONTRIBUTING.md)
- Vulnerability disclosures: [SECURITY.md](docs/SECURITY.md)

## License

[MIT](LICENSE)
