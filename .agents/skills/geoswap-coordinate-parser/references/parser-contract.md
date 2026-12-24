# Parser Contract

## Entry Points

- Main parser: `packages/core/src/parseUniversal/index.ts`
  - `parseUniversal(input, options?)`: parse, then convert to every output
    format.
  - `convertCoordinate(input, outputFormat, options?)`: parse, then convert to
    one output format.
  - Both share a private `parseToDecimal()` step, which pairs with the private
    `convertToAllFormats()` and `convertToFormat()` converters. Keep it
    private; `parseUniversal` is the public parse entry point.
- Types: `packages/core/src/parseUniversal/types.ts` (every result type lives
  here and is re-exported from `@geoswap/core`)
- Detection: `packages/core/src/parseUniversal/parsers/detectFormat.ts`
- Extension submit flow:
  `apps/extension/src/components/coordinateForm/parseSubmittedCoordinates.ts`

## Result Shape

`ParseResult` is one of:

- `ConversionOutput`
- `AmbiguousResult`
- `{ error: ParseError }`

`ConversionOutput` includes:

- `detectedFormat`
- optional `order`: `lat,lng` or `lng,lat`
- `decimal`: `{ lat, lng, altitude? }`
- `ddm`
- `dms`
- `packedDdm`
- `packedDms`
- `utm`
- `mgrs`
- `usng`
- `maidenhead`
- `ecef`
- `geohash`
- `plusCode`
- `gars`
- `georef`
- `geojson`
- `wkt`

Use `lng`, not `lon`, in TypeScript parser output.

`ConvertResult` (from `convertCoordinate`) mirrors `ParseResult` with one
string value per reading:

- `FormattedOutput`: `detectedFormat`, optional `order`, `value`
- `AmbiguousFormattedResult`: `detectedFormat` and both `interpretations`
- `{ error: ParseError }`

Each `value` is the same string the conversion sheet shows
(`buildConversionRows()` in `packages/core/src/display.ts`).

### Points Outside UTM Limits

For a point outside the UTM latitudes (80S to 84N), the `utm` output holds UPS
(`Z 2106113.16mE 1398202.34mN`) and `mgrs` and `usng` hold polar MGRS
(`Z BA 06113 98202`). `parseUniversal()` and `convertCoordinate()` agree.
Do not return `POLAR_NOT_SUPPORTED` for these points.

## Error Handling

Never let invalid user input throw through app code. Return a structured
`ParseError` with one of the current codes:

- `EMPTY_INPUT`
- `INVALID_FORMAT`
- `OUT_OF_RANGE`
- `AMBIGUOUS_FORMAT`
- `ALTITUDE_NOT_ALLOWED`
- `POLAR_NOT_SUPPORTED`

Conversion helpers may throw internally, but `parseUniversal()` should catch and
return an `INVALID_FORMAT` error for user-facing failures.

## Ambiguity

Plain two-number DD inputs can be ambiguous:

- If both `lat,lng` and `lng,lat` are geometrically valid, return
  `interpretations` with both possibilities.
- If only one order is valid, return a single `ConversionOutput`.
- If neither order is valid, return an error.

Formats that should not be ambiguous:

- Any latitude/longitude format with explicit N/S/E/W direction letters.
- UTM, MGRS, and USNG.
- GeoJSON and WKT, because their order is defined by spec.
- Labeled latitude/longitude (`lat: …, lng: …`), because the keys say which
  value is which. The first key sets `order`.

## Detection Order

Follow current `detectFormat()` behavior. The high-level order is:

0. Labeled latitude/longitude, read from the raw input and detected as the
   format of its values (`Unknown` when its fields can't be read)
1. GeoJSON
2. WKT
3. UTM, then UPS (detected as `UTM`)
4. MGRS, then polar MGRS
5. USNG
6. Maidenhead
7. GARS
8. GEOREF
9. ECEF
10. Plus Code / Open Location Code
11. Geohash, except in-range packed DDM/DMS in whole minutes or seconds
    (`402646N0795856W`), which only uses geohash characters
12. Latitude/longitude formats

Check the source before changing ordering; false positives are common in this
domain.

## Normalization

- Normalize copy/paste artifacts before parsing.
- Preserve structured syntax for JSON and WKT.
- Read labeled latitude/longitude before normalization, which would turn its
  quotes into minute/second symbols and its colons and commas into spaces.
- Support common degree, minute, and second symbol variants where relevant.
- Flexible separators such as commas, pipes, slashes, underscores, and repeated
  spaces are accepted for latitude/longitude inputs where the implementation
  supports them.

## Precision Options

Current `PrecisionOptions` keys include:

- `decimal`
- `ddm`
- `utm`
- `mgrs`
- `geohash`
- `plusCode`
- `maidenhead`
- `dms`
- `ecef`
- `padDecimals`
- `preserveAltitude`

Keep settings UI and parser options aligned with
`apps/extension/src/utils/settings.ts`.

## Known Constraints

- Short Plus Code recovery is not supported.
- Arbitrary map projections are a Pro feature concept, not current parser
  support.
- Geodesic calculations such as distance and bearing are outside the current
  parser contract.

## Dependencies

Use existing dependencies before adding new ones:

- `geodesy` for UTM and MGRS conversion. It has no UPS, so UPS and polar
  MGRS live in `ups.ts`.
- `gars-utils` for GARS conversion.
- `ngeohash` for Geohash conversion.
- `@turf/invariant` for GeoJSON validation.
- Local Open Location Code implementation in `openLocationCode.ts`.

## Test Expectations

For parser behavior changes, add or update focused tests for:

- Format detection.
- Valid examples for the touched format.
- Invalid and out-of-range inputs.
- Ambiguous DD input where applicable.
- Unicode normalization or separator handling if touched.
- Precision and altitude behavior if touched.
- Submit-time parsing behavior when extension flow changes.

Primary parser test file:
`packages/core/src/parseUniversal/index.test.ts` (covers `parseUniversal`,
`convertCoordinate`, and labeled input).

Extension submit-flow tests:
`apps/extension/src/components/coordinateForm/parseSubmittedCoordinates.test.ts`.
