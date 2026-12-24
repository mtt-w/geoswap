# GeoSwap

[![npm version](https://img.shields.io/npm/v/geoswap)](https://www.npmjs.com/package/geoswap)
[![CI](https://img.shields.io/github/actions/workflow/status/mtt-w/geoswap/ci.yml?branch=main&label=CI)](https://github.com/mtt-w/geoswap/actions/workflows/ci.yml)
[![Chrome Web Store version](https://img.shields.io/chrome-web-store/v/ndennffijihcboipmjfidbfdddejeadg?label=chrome)](https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg)
[![Firefox Add-ons version](https://img.shields.io/amo/v/geoswap?label=firefox)](https://addons.mozilla.org/en-US/firefox/addon/geoswap/)
[![MIT license](https://img.shields.io/npm/l/geoswap)](LICENSE)

Parse, convert and project geographic coordinates in JavaScript and TypeScript.
GeoSwap reads 16 coordinate formats, shows both possible interpretations when
the order is ambiguous (Y,X vs X,Y), and converts results across geodetic, grid,
geocentric, and projected coordinate systems. It can also performantly run bulk
file conversions.

Prefer not to code? Use the [web app](https://geoswap.io), or the extension for
[Chrome](https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg)
or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/geoswap/).

## Install

```bash
npm install geoswap
```

ESM only. Needs Node.js 20 or later, and also works in browsers and edge
runtimes.

## Quick start

`parseUniversal` detects the format and returns every conversion at once:

```ts
import { parseUniversal } from 'geoswap'

const point = parseUniversal(`40°26'46"N 79°58'56"W`)

if ('error' in point) {
  console.error(point.error.message)
} else if ('utm' in point) {
  console.log(point.detectedFormat) // DMS
  console.log(point.utm) // 17N 586309.93 4477770.44
  console.log(point.decimal) // { lat: 40.446111, lng: -79.982222 }
}
```

`convertCoordinate` returns just the format you ask for:

```ts
import { convertCoordinate } from 'geoswap'

const mgrs = convertCoordinate('lat: 40.446, lng: -79.982', 'MGRS')
if ('value' in mgrs) console.log(mgrs.value) // 17T NE 86328 77758
```

### Ambiguous order

`31.1342, 29.9794` is Alexandria read one way and the Great Pyramid of Giza read
the other. When both orders are valid, you get both readings:

```ts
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

Decimal degrees, degrees decimal minutes, degrees minutes seconds, packed DDM
and DMS, UTM (with UPS at the poles), MGRS, USNG, Maidenhead, ECEF, Geohash,
Plus Codes, GARS, GEOREF, GeoJSON and WKT.

## More modules

Each has its own import, so your bundle only includes what you use:

| Import                | What it does                                             |
| --------------------- | -------------------------------------------------------- |
| `geoswap/projections` | Convert to national grids, State Plane and other systems |
| `geoswap/country`     | Find the country or sea for a point, offline             |
| `geoswap/bulk`        | Convert CSV, TXT and GeoJSON files                       |
| `geoswap/geocode`     | Look up place names with your own provider API key       |

```ts
import { countryLabel, lookupCountry } from 'geoswap/country'
import { findCrs, toProjected } from 'geoswap/projections'

const country = lookupCountry(40.446, -79.982)
if (country) console.log(countryLabel(country)) // United States

const britishGrid = findCrs(27700)
if (britishGrid) console.log(toProjected(51.500729, -0.124625, britishGrid))
```

See the [package docs](packages/core/README.md) for every module and option, and
the [changelog](packages/core/CHANGELOG.md) for what's new.

## Contributing

This repo holds the npm package, the web app and the browser extension. To run
them locally or send a change, start with
[CONTRIBUTING.md](docs/CONTRIBUTING.md). Report security issues through
[SECURITY.md](docs/SECURITY.md).

## License

[MIT](LICENSE)
