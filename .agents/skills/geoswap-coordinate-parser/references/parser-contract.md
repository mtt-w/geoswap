# Parser Contract

## Entry Points

- Main parser: `packages/core/src/parseUniversal/index.ts`
- Types: `packages/core/src/parseUniversal/types.ts`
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

## Detection Order

Follow current `detectFormat()` behavior. The high-level order is:

1. GeoJSON
2. WKT
3. UTM
4. MGRS
5. USNG
6. Maidenhead
7. GARS
8. GEOREF
9. ECEF
10. Plus Code / Open Location Code
11. Geohash
12. Latitude/longitude formats

Check the source before changing ordering; false positives are common in this
domain.

## Normalization

- Normalize copy/paste artifacts before parsing.
- Preserve structured syntax for JSON and WKT.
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

- UPS / polar MGRS and UTM are not implemented.
- UTM, MGRS, and USNG are limited to non-polar regions.
- Short Plus Code recovery is not supported.
- Arbitrary map projections are a Pro feature concept, not current parser
  support.
- Geodesic calculations such as distance and bearing are outside the current
  parser contract.

## Dependencies

Use existing dependencies before adding new ones:

- `geodesy` for UTM and MGRS conversion.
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
`packages/core/src/parseUniversal/index.test.ts`.

Extension submit-flow tests:
`apps/extension/src/components/coordinateForm/parseSubmittedCoordinates.test.ts`.
