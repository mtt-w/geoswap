---
applyTo: '**'
---

# Universal Coordinate Parser Specification

## IMPLEMENTATION STATUS

✅ **COMPLETE** - All 16 coordinate formats implemented and tested

**Location**: `packages/core/src/parseUniversal/`

**Last Updated**: May 20, 2026

**Recent Updates**: Added Open Location Code / Plus Code parsing and output

---

## PROJECT OVERVIEW

Build a **universal coordinate parser and converter** that accepts coordinates in **any common format** and converts them to **all other supported formats**. The parser should be:

- **Lightweight** (targeting browser extensions and AWS Lambda)
- **Globally aware** (support poles when possible)
- **Robust** (handle Unicode variants, ambiguity, and edge cases)
- **Flexible** (accept multiple input styles for the same format)

---

## SUPPORTED INPUT FORMATS

### 1. Latitude/Longitude (Decimal Degrees, DDM, DMS)

#### Decimal Degrees (DD)

- `40.446, -79.982`
- `40.446° N, 79.982° W`
- `40.446N 79.982W`
- `N40.446 W79.982`

#### Degrees Decimal Minutes (DDM)

- `40° 26.767' N, 79° 58.933' W`
- `40 26.767 N 79 58.933 W`
- `N40 26.767 W79 58.933`

#### Degrees Minutes Seconds (DMS)

- `40° 26' 46" N, 79° 58' 56" W`
- `40 26 46 N 79 58 56 W`
- `84°17'14.0363"N, 042°14'52.4473"E` (with decimal seconds)

#### Packed Degrees Decimal Minutes (Packed DDM)

- `4007.38N7407.38W`
- `4025.0999N7438.4668W`
- `07438.4668W4025.0999N`

#### Packed Degrees Minutes Seconds (Packed DMS)

- `400722.8N740722.8W`
- `402505.994N743828.008W`
- `0402505.995E743828.007S`

#### Triple-number with optional altitude

- `23, 55, 122` → ambiguous (both `lat,lon,altitude` and `lon,lat,altitude` valid)
- `40.446, -79.982, 250` → lat, lon, altitude in meters

#### altitude handling

- altitude is **optional** for lat/lon formats (DD/DDM/DMS/Packed DDM/Packed DMS)
- Can be appended as a third number or with `m` suffix (e.g., `250m`)
- altitude is **not allowed** for UTM/MGRS (they're 2D grid systems)

---

### 2. UTM (Universal Transverse Mercator)

**Format**: `zone hemisphere easting northing`

**Examples**:

- `17 N 589138.14 4477813.19` (NGA style with decimals)
- `17 N 589138 4477813` (geodesy style, integers)
- `18 N 584419 4511486`

**Rules**:

- Zone: 1–60
- Hemisphere: N or S
- Easting/Northing: meters (can include decimals)
- **No altitude allowed**
- Valid for latitudes between 80°S and 84°N

---

### 3. MGRS (Military Grid Reference System) — UTM Zones

**Format**: `zone letter 100km-square easting northing`

**Examples**:

- `33TWN0000410000` (compact, no spaces)
- `33T WN 00004 10000` (spaced)
- `17TNE8913847781`

**Rules**:

- Zone: 1–60
- Latitude band letter: C–X (skipping I and O)
- 100km square: 2 letters (A–Z, skipping I and O)
- Easting/Northing: variable precision (2–5 digits per side)
- **No altitude allowed**
- Valid for latitudes between 80°S and 84°N

---

### 4. USNG (U.S. National Grid)

**Format**: Same as MGRS but with spaces

**Examples**:

- `17T NE 89138 47781`
- `33T WN 00004 10000`

**Rules**:

- Functionally identical to MGRS
- Just a spaced-out representation
- Parse by converting to compact MGRS

---

### 5. UTM/MGRS at Poles — UPS (Universal Polar Stereographic)

**Coverage**: 84°N–90°N and 80°S–90°S

**Zone letters**: A, B (south), Y, Z (north)

**Examples**:

- `ZGC2677330125` (North Pole region)
- `Z2426773E1530125N` (with explicit E/N indicators)

**Rules**:

- Zone letter instead of numeric zone
- Same 100km grid square + easting/northing format as MGRS
- Uses **polar stereographic projection** (different math than UTM)
- **Status**: Not yet fully implemented in most libraries

---

### 6. Maidenhead Locator

**Format**: Alternating letters and numbers, 4–14 characters

**Examples**:

- `FN00aa` (6 chars, ~5 km precision)
- `FN00aa12bc` (10 chars, ~3.5 m precision)
- `FN00aa12bc34de` (14 chars, sub-meter precision)

**Rules**:

- First two chars: field letters (A–R)
- Next two chars: square numbers (0–9)
- Next two chars: subsquare letters (a–x)
- Optionally: more pairs of numbers + letters for finer precision
- Used in amateur radio

---

### 7. ECEF (Earth-Centered, Earth-Fixed)

**Format**: Three space-separated numbers representing X, Y, Z in meters

**Examples**:

- `1113194.91 -4841695.21 4078625.30`
- `1113194.91, -4841695.21, 4078625.30`

**Rules**:

- X, Y, Z coordinates from Earth's center in meters
- Based on WGS84 ellipsoid
- Can optionally include altitude in the conversion process
- Requires **detection by range**: all three values typically > 1,000,000 meters from origin

---

### 8. Geohash

**Format**: Base32 alphanumeric string, 1–12 characters

**Examples**:

- `dr5ru7k28f` (9 chars, ~19 m precision)
- `u4pruydq` (8 chars, ~38 m precision)

**Rules**:

- Alphabet: `0123456789bcdefghjkmnpqrstuvwxyz` (no 'a', 'i', 'l', 'o')
- Encodes lat/lon into a single hierarchical string
- Longer = more precise
- Used in spatial indexing and databases

---

### 9. Open Location Code / Plus Code

**Format**: Full Open Location Code with a `+` separator

**Examples**:

- `7FG49QCJ+2V` (standard 10-digit full code)
- `849VCWC8+Q48` (extra precision)

**Rules**:

- Alphabet: `23456789CFGHJMPQRVWX`
- Full codes can be decoded offline with no geocoder or data tables
- Short Plus Codes require a nearby reference location and are not supported by `parseUniversal`
- Plus Codes represent an area; GeoSwap uses the decoded area center as the decimal coordinate

---

### 10. GARS (Global Area Reference System)

**Format**: Zone number (1–720), latitude band (AA–QZ), optional quadrant (1–4), optional keypad (1–9)

**Examples**:

- `213LX17` (full precision)
- `213LX` (base cell only)

**Rules**:

- Longitude band: 001–720 (each = 0.5° longitude)
- Latitude band: AA–QZ (each = 0.5° latitude)
- Quadrant (optional): 1–4 for 15-minute subdivisions
- Keypad (optional): 1–9 for 5-minute subdivisions
- Used in aviation and military navigation

---

### 11. GEOREF (World Geographic Reference System)

**Format**: 15°×15° cells subdivided into 1°×1° cells, then minutes

**Examples**:

- `PGAM16281221` (full precision, 0.01 minutes)
- `PGAM1628` (minute precision)

**Rules**:

- First two chars: 15°×15° longitude cell (A-Z, excluding I and O)
- Next two chars: 15°×15° latitude cell (A-Z, excluding I and O)
- Next two chars: 1°×1° longitude subcell (A-Z, excluding I and O)
- Next two chars: 1°×1° latitude subcell (A-Z, excluding I and O)
- Remaining digits: minutes (can be subdivided to 0.01 minute precision)
- Used in aviation

---

### 12. GeoJSON Point

**Format**: JSON object with type and coordinates array

**Examples**:

- `{"type":"Point","coordinates":[-79.982,40.446]}`
- `{"type":"Point","coordinates":[-79.982,40.446,250]}` (with altitude)

**Rules**:

- Must be `"type": "Point"` only (no LineString, Polygon, etc.)
- Coordinates: `[longitude, latitude]` or `[longitude, latitude, altitude]`
- WGS84 (lat/lon) in decimal degrees
- **Only Point type allowed**

---

### 13. WKT Point (Well-Known Text)

**Format**: Text representation of a point geometry

**Examples**:

- `POINT(-79.982 40.446)`
- `POINT Z (-79.982 40.446 250)` (with altitude)

**Rules**:

- Format: `POINT(longitude latitude)` or `POINT Z(longitude latitude altitude)`
- `Z` keyword required if altitude is present
- WGS84 in decimal degrees
- **Only Point type allowed** (no LINESTRING, POLYGON, etc.)

---

## OUTPUT FORMAT

For **any input**, produce an object with the following structure:

```javascript
{
  decimal: {
    lat: number,          // -90 to 90
    lon: number,          // -180 to 180
    altitude: number        // meters above WGS84 ellipsoid
  },
  ddm: {
    lat: string,          // "40° 26.760' N"
    lon: string           // "79° 58.920' W"
  },
  dms: {
    lat: string,          // "40° 26' 45.60\" N"
    lon: string           // "79° 58' 55.20\" W"
  },
  packedDdm: string,      // "DDMM.mmmNDDDMM.mmmW"
  packedDms: string,      // "DDMMSS.sssNDDDMMSS.sssW"
  utm: string,            // "17 N 589138.14 4477813.19"
  mgrs: string,           // "17TNE8913847781" (compact)
  usng: string,           // "17T NE 89138 47781" (spaced)
  maidenhead: string,     // "FN00aa12bc34de" (14 chars)
  ecef: {
    x: number,            // meters
    y: number,            // meters
    z: number             // meters
  },
  geohash: string,        // "dr5ru7k28f" (10 chars)
  plusCode: string,       // "8FVC9G8F+6X"
  gars: string,           // "213LX17"
  georef: string,         // "PGAM16281221"
  geojson: {
    type: "Point",
    coordinates: [lon, lat] or [lon, lat, altitude]
  },
  wkt: string             // "POINT(-79.982 40.446)" or "POINT Z (-79.982 40.446 250)"
}
```

### Configurable Precision Options

```javascript
interface PrecisionOptions {
  decimal?: number      // Decimal places for DD (default: 6)
  utm?: number          // Decimal places for UTM easting/northing (default: 2)
  geohash?: number      // Geohash length 1-12 (default: 10)
  plusCode?: number     // Plus Code length 2|4|6|8|10-15 (default: 10)
  maidenhead?: number   // Maidenhead length 4|6|8|10|12|14 (default: 10)
  dms?: number          // Decimal places for DMS seconds (default: 3)
}
```

---

## KEY FEATURES

### 1. Ambiguity Resolution

When **two numbers** could be interpreted as either **lat, lon** or **lon, lat** (e.g., `25.22, 45.23`):

- Check if both orderings are **geometrically valid** (within lat/lon bounds).
- If **both valid**, return an object with `interpretations` array showing **both possibilities**.
- If **one valid**, use that interpretation.
- If **neither valid**, return an error object (see Error Handling below).

Example:

```javascript
{
  interpretations: [
    { order: "lat, lon", decimal: { lat: 25.22, lon: 45.23 }, ... },
    { order: "lon, lat", decimal: { lat: 45.23, lon: 25.22 }, ... }
  ]
}
```

### 2. Error Handling

Use **graceful error handling** - never throw exceptions that could break the app. Return structured error objects:

```javascript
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
```

### 3. Altitude Handling

- **Allowed for**: Lat/Lon (DD/DDM/DMS), GeoJSON, WKT
- **Not allowed for**: UTM, MGRS, USNG (return `ALTITUDE_NOT_ALLOWED` error)
- **Optional**: Defaults to undefined if not provided
- **ECEF uses altitude** in the conversion

### 4. Unicode Normalization

- Apply **NFKC normalization** to handle copy-paste artifacts
- Support **all common Unicode variants** of degree/minute/second symbols:
  - Degree: `°` (U+00B0), `˚` (U+02DA), `ᵒ` (U+1D52), `º` (U+00BA)
  - Minute: `'` (U+0027), `′` (U+2032), `'` (U+2019), `ʹ` (U+02B9)
  - Second: `"` (U+0022), `″` (U+2033), `ʺ` (U+02BA)

### 5. Format Detection Order

Try to detect in this order (to avoid false positives):

1. GeoJSON (JSON structure)
2. WKT (starts with `POINT(`)
3. MGRS (UTM zones 1–60 + letters)
4. UTM (zone number + hemisphere letter + easting + northing)
5. USNG (formatted MGRS with spaces)
6. Maidenhead (4–14 letter+number pairs)
7. ECEF (three large numbers > 1,000,000)
8. Plus Code / Open Location Code (full codes with `+`)
9. Geohash (1–12 base32 chars)
10. GARS (numeric zone + letter band)
11. Lat/Lon (DD/DDM/DMS with direction letters or as pure numbers)

### 6. Precision Handling

Precision is **configurable** via `PrecisionOptions`. Default values:

- **UTM output**: `.toFixed(2)` for sub-meter precision (e.g., `589138.14`)
- **Maidenhead output**: 10 characters by default; configurable up to 14 characters
- **GARS output**: Include both quadrant and keypad digits
- **Geohash output**: 10 characters (good balance of precision vs length)
- **Plus Code output**: 10 digits by default; extra precision uses 11-15 digits
- **DMS seconds**: 3 decimal places

---

## KNOWN DEPENDENCIES WE UTILIZE

- **`geodesy`** (~271 KB unpacked)
  - For UTM ↔ Lat/Lon conversions
  - For MGRS ↔ Lat/Lon conversions (UTM zones only)
- **`gars-utils`** (~60 KB)
  - For GARS ↔ Lat/Lon conversions
  - Replaced `@ngageoint/gars-js` due to bundling issues
- **`ngeohash`** (~20 KB)
  - For Geohash ↔ Lat/Lon conversions
- **Open Location Code / Plus Code**
  - Implemented locally from Google's Apache-2.0 reference algorithm to avoid adding a runtime dependency
- **`@turf/helpers`** + **`@turf/invariant`**
  - For GeoJSON Point validation

---

## IMPLEMENTATION NOTES

### Completed Features ✅

1. **All 16 Input Formats Supported**
   - DD, DDM, DMS, Packed DDM, Packed DMS
   - UTM, MGRS, USNG
   - Maidenhead, Geohash, Plus Code, GARS, GEOREF
   - ECEF, GeoJSON Point, WKT Point

2. **All 16 Output Formats Generated**
   - Each parsed coordinate converts to all supported formats
   - Configurable precision via `PrecisionOptions`

3. **Ambiguity Resolution**
   - Detects when both lat,lng and lng,lat are geometrically valid
   - Returns both interpretations for user to choose

4. **Unicode Normalization**
   - Handles all degree/minute/second symbol variants
   - Applies symbol replacement BEFORE NFKC normalization

5. **Flexible Separator Handling**
   - Auto-normalizes various separators: commas, pipes (`|`), slashes (`/`, `\`), underscores (`_`), multiple spaces
   - Smart detection skips structured formats (JSON, WKT) to preserve their syntax
   - Allows flexible user input: `"40.446, -79.982"`, `"40.446 | -79.982"`, `"40.446 / -79.982"` all work

6. **Error Handling**
   - Structured error objects with error codes
   - Descriptive messages for all failure cases
   - Never throws exceptions (returns error objects)

7. **UI Integration**
   - Integrated into browser extension
   - Storage layer uses `ParseResult` type
   - Results view displays all conversion outputs

### Architecture

```
packages/core/src/parseUniversal/
├── index.ts              # Main entry point
├── types.ts              # TypeScript definitions
├── normalize.ts          # Unicode normalization
├── parsers/
│   ├── detectFormat.ts   # Format detection logic
│   └── parse*.ts         # Individual format parsers
└── converters/
    └── to*.ts            # Format converters
```

### Test Coverage

- **46 tests, all passing**
- Format detection tests
- Parse accuracy tests
- Round-trip conversion tests
- Error handling tests
- Unicode normalization tests
- Separator handling tests (pipes, slashes, underscores, multiple spaces)

---

## KNOWN LIMITATIONS & FUTURE WORK

### Current Limitations

1. **No UPS support**: MGRS/UTM at poles (84°N–90°N and 80°S–90°S) not yet implemented
2. **No additional projections**: No Web Mercator, State Plane, Lambert Conformal, etc.
3. **No geodesic math**: No distance, bearing, or rhumb line calculations
4. **MGRS/UTM limited to non-polar regions**: `geodesy` doesn't support UPS
5. **GARS precision**: Currently outputs 5-minute precision only
6. **No short Plus Code recovery**: Short Open Location Codes require a nearby reference location or geocoder; `parseUniversal` only accepts full Plus Codes

### Known Issues

- **None** - All implemented formats working correctly

### Future Enhancements

1. **Add UPS support** for true global MGRS/UTM coverage
2. **Integrate `proj4`** for arbitrary projections (Web Mercator, State Plane, etc.)
3. **Add geodesic calculations** (distance, bearing, midpoint, etc.)
4. **Enhanced GEOREF** support for additional precision levels
5. **UI Improvements**:
   - Collapsible format groups
   - Format detection indicator
   - Better error messaging with examples
6. **Input detection improvements**: Use regex patterns to better differentiate similar formats (e.g., DDM vs DMS)

---

## EXAMPLE USAGE

```javascript
// Input any format, get all outputs
const result = parseUniversal('40° 26\' 46" N, 79° 58\' 56" W 250')
console.log(result)
// Output: { decimal: {...}, ddm: {...}, utm: "17 N 589138.14 4477813.19", ... }

// Ambiguous input
const result = parseUniversal('25.22, 45.23')
console.log(result)
// Output: { interpretations: [{order: "lat, lon", ...}, {order: "lon, lat", ...}] }

// Any supported format
parseUniversal('17TNE8913847781') // MGRS
parseUniversal('17 N 589138 4477813') // UTM
parseUniversal('FN00aa12bc') // Maidenhead
parseUniversal('213LX17') // GARS
parseUniversal('{"type":"Point","coordinates":[-79.982,40.446]}') // GeoJSON
parseUniversal('POINT(-79.982 40.446 250)') // WKT with altitude
```

---

## NOTES FOR IMPLEMENTATION

1. **Keep the parser modular** — separate functions for each format's detection and parsing
2. **Normalize early** — apply Unicode normalization and whitespace cleanup to all inputs
3. **Test edge cases** — ambiguous coordinates, poles, dateline, etc.
4. **Handle errors gracefully** — throw descriptive errors with what format was expected
5. **Bundle size matters** — this will run in browser extensions and Lambda, so keep dependencies minimal

---

**Last Updated**: January 2025
