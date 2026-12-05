# Coordinate Formats

`parseUniversal` currently supports these coordinate format families. Treat the
examples as representative coverage targets, not as the only accepted notation.

## Latitude/Longitude

### Decimal Degrees (DD)

- `40.446, -79.982`
- `40.446 N, 79.982 W`
- `40.446N 79.982W`
- `N40.446 W79.982`
- `+27.00 -087.00`
- `27N -87`
- `40.446, -79.982, 250`
- `40.446 -79.982 250m`

### Degrees Decimal Minutes (DDM)

- `40 26.767 N, 79 58.933 W`
- `40 26.767 N 79 58.933 W`
- `N40 26.767 W79 58.933`
- `27 54.00N 087 59.00W`
- `40 26.767 N, 79 58.933 W 250m`

### Degrees Minutes Seconds (DMS)

- `40 26 46 N, 79 58 56 W`
- `40 26 46 N 79 58 56 W`
- `84 17 14.0363 N, 042 14 52.4473 E`
- `40 26 46 N, 79 58 56 W 250m`

### Packed DDM

- `4007.38N7407.38W`
- `4025.0999N7438.4668W`
- `07438.4668W4025.0999N`
- `4025.0999N7438.4668W 250m`

### Packed DMS

- `400722.8N740722.8W`
- `402505.994N743828.008W`
- `0402505.995E743828.007S`
- `402505.994N743828.008W 250m`

Altitude is optional for latitude/longitude formats. It can be appended as a
third number or with an `m` suffix.

### Labeled Latitude/Longitude

- `lat: 40.446, lng: -79.982`
- `lng: -79.982 lat: 40.446`
- `{"latitude": "40.446", "longitude": "-79.982"}`
- `'{lng: -79.982, lat: 40.446}'`
- `lat=40.446&lon=-79.982`
- `lat: 40° 26' 46" N, lng: 79° 58' 56" W, alt: 250`

Rules (`parsers/parseLabeledLatLon.ts`):

- Keys: `lat`, `latitude`, `lng`, `lon`, `long`, `longitude`, and optional
  `alt`, `altitude`, `elevation`, in any case and either order.
- Wrapping: bare text, a `{ }` object, an object in outer quotes, and keys or
  values in single or double quotes. `:`, `=`, or a space between key and
  value; commas, spaces, or `&` between pairs.
- The whole input must be labeled pairs, with exactly one latitude and one
  longitude. Repeated, missing, or extra keys are `INVALID_FORMAT`.
- Each value may be DD, DDM, DMS, or packed DDM/DMS; both values must share a
  format, which becomes the detected format. There is no separate labeled
  `CoordinateFormat`.
- A direction letter must belong to its key's axis (`lat: 40 E` is
  `INVALID_FORMAT`) and wins over a minus sign, as in unlabeled input.
- The first key sets `order`. Labeled input never returns both
  interpretations.
- A selected `overrideFormat` that differs from the values' format is
  `INVALID_FORMAT`, so submit-time fallback reports the detected format.
- Labeled input is read from the raw input, before normalization changes its
  quotes and separators. GeoJSON with a `"type"` key is not labeled input.

## Grid And Spatial Index Formats

### UTM

Format: `zone hemisphere easting northing`

- `17 N 589138.14 4477813.19`
- `17 N 589138 4477813`
- `18 N 584419 4511486`

Rules:

- Zone is `1` through `60`.
- Hemisphere/band is explicit.
- Valid latitude range is 80S through 84N.
- Altitude is not allowed.

### MGRS

Format: `zone band 100km-square easting northing`

- `33TWN0000410000`
- `33T WN 00004 10000`
- `17TNE8913847781`
- `15SWC8081751205`
- `15SWC808512`

Rules:

- Zone is `1` through `60`.
- Latitude band is `C` through `X`, skipping `I` and `O`.
- 100km square is two letters, skipping `I` and `O`.
- Easting/northing precision is variable.
- Altitude is not allowed.

### USNG

USNG is functionally a spaced MGRS representation.

- `17T NE 89138 47781`
- `33T WN 00004 10000`
- `11S MT 82464 75207`

### UPS / Polar MGRS

UPS covers the latitudes UTM leaves out: north of 84N and south of 80S. The
math and the polar MGRS letters live in `packages/core/src/parseUniversal/ups.ts`.

UPS format: `zone easting northing`, with optional `mE`/`mN` units.

- `Z 2426773mE 1530125mN`
- `Z 2106113.16 1398202.34`
- `A 1292051.12mE 2707948.88mN`

Polar MGRS format: `zone 100km-square easting northing`, compact or spaced.

- `ZAH0000000000` (North Pole)
- `B AN 00000 00000` (South Pole)
- `Y ZB 03545 52981`

Rules:

- Zones `Y` and `Z` are north, `A` and `B` south. `A` and `Y` lie west of the
  0°/180° meridian, `B` and `Z` east of it.
- UPS easting and northing are 6 or 7 digits and must lie on the zone's polar
  grid (one 100 km tile of margin past the MGRS squares).
- Polar MGRS column and row letters follow NGA's polar tables; other letters
  are not polar MGRS.
- UPS input is detected as `UTM`, and polar MGRS input as `MGRS`.
- Output: the UTM output holds UPS (`Z 2106113.16mE 1398202.34mN`, using UTM
  precision) and MGRS and USNG hold polar MGRS (using MGRS precision) for a
  point outside 80S to 84N. Exactly 84N and 80S stay UTM.
- Altitude is not allowed.

## Other Supported Inputs

### Maidenhead Locator

- `FN00aa`
- `FN00aa12bc`
- `FN00aa12bc34de`

Rules:

- Alternating letters and numbers, 4 to 14 characters.
- Used in amateur radio.

### ECEF

- `1113194.91 -4841695.21 4078625.30`
- `1113194.91, -4841695.21, 4078625.30`

Rules:

- Three X/Y/Z values in meters from Earth's center.
- Detection relies on large coordinate magnitudes.

### Geohash

- `dr5ru7k28f`
- `u4pruydq`

Rules:

- Alphabet: `0123456789bcdefghjkmnpqrstuvwxyz`.
- Length is configurable in output precision.

### Open Location Code / Plus Code

- `7FG49QCJ+2V`
- `849VCWC8+Q48`

Rules:

- Full codes decode offline.
- Short codes require nearby reference context and are not supported by
  `parseUniversal`.
- GeoSwap uses the decoded area center as the decimal coordinate.

### GARS

- `213LX17`
- `213LX`
- `391JL41`

Rules:

- Longitude zone is `001` through `720`.
- Latitude band is `AA` through `QZ`.
- Optional quadrant is `1` through `4`.
- Optional keypad is `1` through `9`.

### GEOREF

- `PGAM16281221`
- `PGAM1628`

Rules:

- Based on 15-degree cells subdivided into 1-degree cells, then minutes.

### GeoJSON Point

- `{"type":"Point","coordinates":[-79.982,40.446]}`
- `{"type":"Point","coordinates":[-79.982,40.446,250]}`
- `{"type":"Feature","geometry":{"type":"Point","coordinates":[-79.982,40.446]},"properties":{}}`

Rules:

- Only `Point` geometry is supported.
- Coordinate order is `[longitude, latitude]` or `[longitude, latitude, altitude]`.

### WKT Point

- `POINT(-79.982 40.446)`
- `POINT Z (-79.982 40.446 250)`

Rules:

- Only `POINT` is supported.
- Coordinate order is `longitude latitude`.
- `Z` indicates altitude.
