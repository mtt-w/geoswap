# GeoSwap Copilot Instructions

## Project Overview

GeoSwap is a coordinate toolkit with a **browser extension** (WXT-based, targeting Brave/Firefox) and a Cloudflare-targeted React Router web app shell. Users input coordinates in various formats, and the extension shows both possible interpretations (lat,lng vs lng,lat) with maps and conversion outputs.

**Core value prop**: Instantly resolve the ambiguity of coordinate order (Y,X vs X,Y) with visual confirmation.

## Architecture

### Tech Stack

- **Repo shape**: npm workspaces with the extension in `apps/extension` and shared parser code in `packages/core`
- **Extension framework**: [WXT](https://wxt.dev/) with React 19 + React Compiler
- **Web framework**: React Router framework mode targeting Cloudflare Workers
- **UI**: Chakra UI v3 with custom theme (`apps/extension/src/theme/index.ts`)
- **Routing**: React Router with `MemoryRouter` (extension context, no URL bar)
- **Maps**: MapLibre GL via `react-map-gl/maplibre` with CARTO basemaps
- **Storage**: WXT's typed storage API synced to browser (`storage.defineItem`)
- **Backend**: Better Auth/Postgres planned, not implemented yet

### Key Data Flow

```
User types coordinates → detectFormat() updates the local format selector
Submit button → parseSubmittedCoordinates() → parseUniversal() → storage.sync
                                                             ↓
                                                  Results view renders stored ParseResult
                                                  without reparsing on render
```

Parsing is submit-driven. Typing may update the selected format hint, but it
must not update result data. Keep `parseUniversal()` calls behind
`parseSubmittedCoordinates()` unless you are working on parser internals or
tests.

### Directory Structure

- `apps/extension/src/entrypoints/popup/` - Extension popup entry point
- `apps/extension/src/router/views/` - Page components (Home, Results, Pro, Settings)
- `apps/extension/src/components/coordinateForm/` - Input form with TanStack Form
- `apps/extension/src/components/results/` - Result display: maps, cards, clipboard
- `apps/extension/src/hooks/useStorage.ts` - Reactive wrapper for WXT storage
- `apps/web/app/views/` - Web app page views
- `apps/web/app/api/` - Web app resource routes
- `apps/web/app/components/` - Web app UI and layout components
- `packages/core/src/parseUniversal/` - **Core parsing logic** (current universal parser + converters)

## Development Commands

```bash
npm install          # Install dependencies
npm run dev:extension # Dev server (Brave)
npm run dev:extension:firefox # Dev server (Firefox)
npm run dev:web      # Web app dev server
npm run build:extension # Production build
npm run build:extension:firefox # Firefox production build
npm run build:web    # Web app production build
npm run typecheck    # TypeScript validation
npm test             # Vitest unit tests
npm run format:check # Prettier check
npm run format       # Prettier write
npm run chakra:add   # Add Chakra UI snippets
```

The repo pins Node through `mise.toml`. If `node` or `npm` is missing from the
Codex sandbox PATH, run the same commands through `mise exec --`, for example:

```bash
mise exec -- npm test
mise exec -- npm run typecheck
mise exec -- npm run format:check
```

## Environment Variables

No extension environment variables are required right now.

## Code Patterns

### Storage Pattern

Use WXT's typed storage items defined in `apps/extension/src/utils/storage.ts`:

```typescript
// Define typed storage item
export const storeSubmittedValue = storage.defineItem<string>(
  'sync:submittedValue',
  { fallback: '', version: 2 }
)

// Use in components via hook
const { value, setValue, isLoading } = useStorage(storeSubmittedValue)
```

Recent result state is split intentionally:

- `storeSubmittedValue` stores the raw submitted input string.
- `storeSelectedFormat` stores the last submitted/selected format.
- `storeSubmitted` stores the `ParseResult` produced on submit.
- `storeFormatFallback` stores fallback metadata when a selected format fails
  but auto-detection succeeds.

Do not make the Results view reparse from storage. It should render
`storeSubmitted` and apply display-only settings such as preferred output
formats and precision.

### Settings Pattern

User settings live in `apps/extension/src/utils/settings.ts` and are persisted with
`storeUserSettings`. Add settings through `UserSettings`,
`defaultUserSettings`, and `normalizeUserSettings()` so older stored settings
remain compatible.

Use `outputFormatOptions` as the source of truth for result-format lists and
bulk actions. Do not duplicate format keys in Settings UI.

### Component Exports

Use barrel exports (`index.ts`) for component folders:

```typescript
// apps/extension/src/components/results/index.ts
export * from './clipboardCard'
export * from './resultColumn'
```

### Import Aliases

Use `@/` path alias for src imports:

```typescript
import { CoordinateForm } from '@/components/coordinateForm'
import { useStorage } from '@/hooks/useStorage'
```

### Theme Colors

Custom semantic colors: `blue`, `lime`, `gray`. Use Chakra's color palette system:

```typescript
color={`${color}.500`}
colorPalette={color}
```

## Pro Account Features

Pro accounts unlock:

- **Reverse geocoding** - Location name from coordinates
- **Additional output formats** - Extended conversion options
- **History** - List of coordinate lookups
- **Bulk conversion** - Upload CSV/GeoJSON and output CSV of converted coordinates
- **Interactive map mode** - Click map to get coordinates
- **On-page coordinate popover** - Right-click or highlight coordinates anywhere on the web and show the full conversion sheet in-page without copying, pasting, or leaving the source page
- **Alternate map projections** - PROJ4JS implementation, select projection results to display

## User Defined Settings

Settings accessible via `apps/extension/src/router/views/settings.tsx`:

- **Coordinate order preference** - Preferred display ordering for ambiguous results.
- **Precision controls** - Basic presets plus advanced per-format precision.
- **Preferred output formats** - Toggle result formats; derive bulk select/deselect from `outputFormatOptions`.
- **Formatting options** - Decimal padding and altitude preservation.
- **Dev mode settings** - Development-only toggles such as debug tools and pro-mode override.

The `useIsProAccount` hook in `apps/extension/src/hooks/useIsProAccount.ts` controls feature
gating. It returns `user.isPro` when auth provides a boolean. Otherwise, it uses
`settings.enableProMode` only in development builds and returns `false` in
production. Keep pro-mode overrides development-only unless explicitly asked to
change production behavior.

## Route Placeholders

If a route or feature is not implemented yet, add an explicit lightweight
"coming soon" placeholder instead of leaving a bare heading or blank screen.

## Testing

Use Vitest for unit testing. Tests are already configured in `package.json`.
Focus test coverage on:

- **Coordinate parser** - All input format variations and edge cases
- **Submit-time parsing flow** - `parseSubmittedCoordinates()` should own
  selected-format parsing and fallback behavior
- **Settings normalization** - Stored partial/invalid settings should normalize
  without losing defaults
- **Conversion functions** - Round-trip accuracy
- **Ambiguity resolution** - Both interpretations returned correctly

Run tests:

```bash
npm test             # Run once
npm run test:watch   # Watch mode
npm run test:coverage # With coverage report
```

## Extension Constraints

- **Bundle size matters** - This runs in browser extensions and Lambda
- **No server-side rendering** - Pure client-side React
- **Storage sync** - Use `sync:` prefix for cross-device sync, `local:` for device-only
- **Permissions** - Only `storage` permission currently declared in `apps/extension/wxt.config.ts`

## UI Components

Chakra UI v3 snippets live in `apps/extension/src/components/ui/`. Add new ones with:

```bash
npm run chakra:add
```

Custom components wrap Chakra primitives. The `Provider` component in `apps/extension/src/components/ui/provider.tsx` sets up theming and color mode.

---

# Universal Coordinate Parser Implementation Guide

**STATUS**: `parseUniversal` in `packages/core/src/parseUniversal/` is the active parser.

## Goal

Build a **universal coordinate parser** that:

1. Accepts coordinates in **any common format**
2. Converts to **all supported output formats**
3. Handles **ambiguity** (lat,lng vs lng,lat) with dual interpretations
4. Is **lightweight** for browser extension and Lambda deployment

## Reference Materials

- **ArcGIS notation formats**: https://pro.arcgis.com/en/pro-app/latest/tool-reference/data-management/supported-notation-formats.htm
- **QGIS coordinates-converter**: https://github.com/a-abdelkarim/coordinates-converter
- **Full parser spec**: `.github/instructions/coordinate_parser_spec.instructions.md`

## Supported Input Formats

### 1. Decimal Degrees (DD)

```
40.446, -79.982
40.446° N, 79.982° W
40.446N 79.982W
N40.446 W79.982
+27.00 -087.00
27N -87
40.446, -79.982, 250
40.446 -79.982 250m
```

### 2. Degrees Decimal Minutes (DDM)

```
40° 26.767' N, 79° 58.933' W
40 26.767 N 79 58.933 W
N40 26.767 W79 58.933
27 54.00N 087 59.00W
40° 26.767' N, 79° 58.933' W 250m
```

### 3. Degrees Minutes Seconds (DMS)

```
40° 26' 46" N, 79° 58' 56" W
40 26 46 N 79 58 56 W
84°17'14.0363"N, 042°14'52.4473"E
40° 26' 46" N, 79° 58' 56" W 250m
```

### 4. Packed DDM (Packed Degrees Decimal Minutes)

```
4007.38N7407.38W
4025.0999N7438.4668W
07438.4668W4025.0999N
4025.0999N7438.4668W 250m
```

### 5. Packed DMS (Packed Degrees Minutes Seconds)

```
400722.8N740722.8W
402505.994N743828.008W
0402505.995E743828.007S
402505.994N743828.008W 250m
```

### 6. UTM (Universal Transverse Mercator)

```
17 N 589138.14 4477813.19       # zone hemisphere easting northing
17 N 589138 4477813
554577,4183342,10S              # easting,northing,zone
```

### 7. MGRS (Military Grid Reference System)

```
33TWN0000410000                 # Compact
33T WN 00004 10000              # Spaced
17TNE8913847781
15SWC8081751205                 # 1-meter precision
15SWC808512                     # 100-meter precision
```

### 8. USNG (U.S. National Grid)

```
17T NE 89138 47781              # Same as MGRS but always spaced
11S MT 82464 75207
```

### 9. Maidenhead Locator

```
FN00aa                          # 6 chars (~5 km precision)
FN00aa12bc                      # 10 chars (~3.5 m precision)
FN00aa12bc34de                  # 14 chars (sub-meter precision)
```

### 10. ECEF (Earth-Centered, Earth-Fixed)

```
1113194.91 -4841695.21 4078625.30
1113194.91, -4841695.21, 4078625.30
```

Detection: All three values typically > 1,000,000 meters

### 11. Geohash

```
dr5ru7k28f                      # 10 chars
u4pruydq                        # 8 chars
```

Alphabet: `0123456789bcdefghjkmnpqrstuvwxyz` (no 'a', 'i', 'l', 'o')

### 12. Open Location Code / Plus Code

```
7FG49QCJ+2V                     # Full code
849VCWC8+Q48                    # Extra precision
```

Full Plus Codes decode offline. Short Plus Codes require a nearby reference
location and are not supported by `parseUniversal`.

### 13. GARS (Global Area Reference System)

```
213LX17                         # Full precision
213LX                           # Base cell only
391JL41
```

### 14. GEOREF (World Geographic Reference System)

```
PGAM16281221                    # Full precision (0.01 minutes)
PGAM1628                        # Minute precision
```

Based on 15°×15° cells subdivided into 1°×1° cells, then 60×60 minutes.

### 15. GeoJSON Point

```json
{"type":"Point","coordinates":[-79.982,40.446]}
{"type":"Point","coordinates":[-79.982,40.446,250]}
```

Only `Point` type supported. Order is always `[longitude, latitude]`.

### 16. WKT Point (Well-Known Text)

```
POINT(-79.982 40.446)
POINT Z (-79.982 40.446 250)
```

Only `Point` type supported.

## Output Format Structure

```typescript
interface ParseResult {
  // For ambiguous inputs (both lat,lng and lng,lat valid)
  detectedFormat?: CoordinateFormat
  interpretations?: [
    { order: 'lat,lng', ...ConversionOutput },
    { order: 'lng,lat', ...ConversionOutput }
  ]

  // For unambiguous inputs (single interpretation)
  ...ConversionOutput
}

interface ConversionOutput {
  detectedFormat: CoordinateFormat
  order?: 'lat,lng' | 'lng,lat'
  decimal: { lat: number, lng: number, altitude?: number }
  ddm: { lat: string, lng: string }
  dms: { lat: string, lng: string }
  packedDdm: string      // "DDMM.mmmNDDDMM.mmmW"
  packedDms: string      // "DDMMSS.sssNDDDMMSS.sssW"
  utm: string           // "17 N 589138.14 4477813.19"
  mgrs: string          // "17TNE8913847781"
  usng: string          // "17T NE 89138 47781"
  maidenhead: string    // "FN00aa12bc34de" (14 chars)
  ecef: { x: number, y: number, z: number }
  geohash: string       // 10 chars
  plusCode: string      // "8FVC9G8F+6X"
  gars: string          // "213LX17"
  georef: string        // "PGAM16281221"
  geojson: { type: 'Point', coordinates: [lng, lat] | [lng, lat, alt] }
  wkt: string           // "POINT(-79.982 40.446)"
}

// Configurable precision options
interface PrecisionOptions {
  decimal?: number      // Decimal places for DD (default: 6)
  utm?: number          // Decimal places for UTM easting/northing (default: 2)
  geohash?: number      // Geohash length 1-12 (default: 10)
  plusCode?: number     // Plus Code length 2|4|6|8|10-15 (default: 10)
  maidenhead?: number   // Maidenhead length 4|6|8|10|12|14 (default: 10)
  dms?: number          // Decimal places for DMS seconds (default: 3)
}
```

## Error Handling

Use **graceful error handling** - never throw exceptions that could break the app. Return structured error objects:

```typescript
// Error codes for common issues
type ErrorCode =
  | 'EMPTY_INPUT'           // No input provided
  | 'INVALID_FORMAT'        // Could not detect any valid format
  | 'OUT_OF_RANGE'          // Values outside valid bounds
  | 'AMBIGUOUS_FORMAT'      // Could match multiple formats (rare)
  | 'ALTITUDE_NOT_ALLOWED'  // Altitude provided for UTM/MGRS/USNG
  | 'POLAR_NOT_SUPPORTED'   // UPS regions not implemented

// Example return for invalid input
{
  error: {
    code: 'OUT_OF_RANGE',
    message: 'Latitude must be between -90 and 90. Got: 95.5'
  }
}

// Example return for valid but ambiguous input
{
  interpretations: [
    { order: 'lat,lng', decimal: { lat: 25.22, lng: 45.23 }, ... },
    { order: 'lng,lat', decimal: { lat: 45.23, lng: 25.22 }, ... }
  ]
}
```

## Format Detection Order

Try formats in this order to avoid false positives:

1. **GeoJSON** - Check for JSON structure with `"type":"Point"`
2. **WKT** - Starts with `POINT(`
3. **MGRS** - UTM zone (1-60) + latitude band letter + grid square
4. **UTM** - Zone number + hemisphere + easting + northing
5. **USNG** - Formatted MGRS with spaces
6. **Maidenhead** - 4-14 letter+number alternating pairs
7. **ECEF** - Three large numbers (all > 1,000,000)
8. **Plus Code / Open Location Code** - Full codes with `+`
9. **Geohash** - 1-12 base32 chars (specific alphabet)
10. **GARS** - Numeric zone (001-720) + letter band
11. **Lat/Lng** - DD/DDM/DMS/Packed DDM/Packed DMS with optional direction letters

## Unicode Normalization

Apply **NFKC normalization** before parsing. Support these symbol variants:

| Symbol | Variants                                                              |
| ------ | --------------------------------------------------------------------- |
| Degree | `°` (U+00B0), `˚` (U+02DA), `ᵒ` (U+1D52), `º` (U+00BA), `^`, `~`, `*` |
| Minute | `'` (U+0027), `′` (U+2032), `'` (U+2019), `ʹ` (U+02B9)                |
| Second | `"` (U+0022), `″` (U+2033), `ʺ` (U+02BA), `¨` (U+00A8)                |

## Ambiguity Resolution Rules

When **two numbers** could be either lat,lng or lng,lat (e.g., `25.22, 45.23`):

1. Check if both orderings are geometrically valid (lat: -90 to 90, lng: -180 to 180)
2. If **both valid** → Return `interpretations` array with both possibilities
3. If **one valid** → Use that interpretation
4. If **neither valid** → Return `{ error: { code: 'OUT_OF_RANGE', message: '...' } }`

Formats that are **never ambiguous**:

- Any format with hemisphere letters (N/S/E/W)
- MGRS, UTM, USNG (have explicit structure)
- GeoJSON, WKT (always lng,lat by spec)

## Altitude Handling

- **Allowed for**: DD, DDM, DMS, Packed DDM, Packed DMS, GeoJSON, WKT
- **Not allowed for**: UTM, MGRS, USNG (return `ALTITUDE_NOT_ALLOWED` error)
- Can be appended as third number or with suffix: `250m`

## Recommended Dependencies

Keep bundle small. These are vetted for size/functionality:

- **`geodesy`** (~271 KB) - UTM ↔ Lat/Lng, MGRS ↔ Lat/Lng
- **`gars-utils`** (~60 KB) - GARS ↔ Lat/Lng
- **`ngeohash`** (~20 KB) - Geohash ↔ Lat/Lng
- **Open Location Code / Plus Code** - Local typed implementation based on Google's Apache-2.0 reference algorithm

## Implementation Architecture

```
packages/core/src/parseUniversal/
├── index.ts                   # Main entry point
├── types.ts                   # Core types
├── normalize.ts               # Unicode normalization + cleanup
├── parsers/
│   ├── index.ts               # Barrel export
│   ├── detectFormat.ts        # Format detection logic
│   ├── parseDD.ts             # Decimal degrees
│   ├── parseDDM.ts            # Degrees decimal minutes
│   ├── parseDMS.ts            # Degrees minutes seconds
│   ├── parsePackedDDM.ts      # Packed DDM
│   ├── parsePackedDMS.ts      # Packed DMS
│   ├── parseUTM.ts            # UTM
│   ├── parseMGRS.ts           # MGRS
│   ├── parseUSNG.ts           # USNG
│   ├── parseMaidenhead.ts     # Maidenhead
│   ├── parseECEF.ts           # ECEF
│   ├── parseGeohash.ts        # Geohash
│   ├── parsePlusCode.ts       # Open Location Code / Plus Code
│   ├── parseGARS.ts           # GARS
│   ├── parseGEOREF.ts         # GEOREF
│   ├── parseGeoJSON.ts        # GeoJSON
│   └── parseWKT.ts            # WKT
└── converters/
    ├── index.ts               # Barrel export
    ├── toDDM.ts
    ├── toDMS.ts
    ├── toPackedDDM.ts
    ├── toPackedDMS.ts
    ├── toUTM.ts
    ├── toMGRS.ts
    ├── toUSNG.ts
    ├── toMaidenhead.ts
    ├── toECEF.ts
    ├── toGeohash.ts
    ├── toPlusCode.ts
    ├── toGARS.ts
    ├── toGEOREF.ts
    ├── toGeoJSON.ts
    └── toWKT.ts
```

## Known Limitations

Document these clearly:

- **No UPS support** - MGRS/UTM at poles (84°N-90°N, 80°S-90°S) not implemented
- **No arbitrary projections** - No Web Mercator, State Plane, Lambert, etc.
- **No geodesic math** - No distance/bearing calculations
- **MGRS/UTM limited** - Only non-polar regions (80°S to 84°N)
- **No short Plus Code recovery** - Short Open Location Codes require a nearby reference location or geocoder; `parseUniversal` only accepts full Plus Codes

## Testing Strategy

Create comprehensive tests for:

1. **Each input format** - Valid inputs, edge cases, invalid inputs
2. **Ambiguity detection** - Both interpretations returned correctly
3. **Unicode normalization** - Copy-paste artifacts handled
4. **Round-trip accuracy** - Parse → Convert → Parse = same result
5. **Error messages** - Descriptive errors for invalid inputs

Example test structure:

```typescript
describe('parseUniversal', () => {
  describe('DD format', () => {
    it('parses basic decimal degrees', () => {})
    it('handles hemisphere letters', () => {})
    it('handles Unicode degree symbols', () => {})
    it('returns both interpretations for ambiguous input', () => {})
  })

  describe('MGRS format', () => {
    it('parses compact MGRS', () => {})
    it('parses spaced MGRS', () => {})
    it('handles variable precision', () => {})
  })

  // ... etc
})
```
