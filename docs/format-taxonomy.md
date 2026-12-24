# Coordinate Format Taxonomy (All Supported Formats)

This document groups lat/lon input variants into their base formats. Most items
are notation differences (spacing, symbols, hemisphere placement) and **do not**
require unique parsers. Only the formats called out as "distinct" require their
own parser/formatter.

## Decimal Degrees (DD)

Notation variants only:

- `40.123, -74.123`
- `40.123 -74.123`
- `40.123°,-74.123°`
- `40.123° N 74.123° W`
- `40.123N74.123W`
- `40.123N 74.123W`
- `40.123, -74.123, 250`
- `40.123 -74.123 250m`

Pairs accept a comma, space, semicolon, pipe, slash, backslash, underscore or
colon. For decimal commas, separate the axes with an explicit delimiter such
as `31,1342; 29,9794`. Use a semicolon if a comma or space could also split
a decimal value. A list of three comma-separated numbers such as
`40,-74,250` or `N40,W74,250` has two axes and an altitude in metres.
`N40 W74,250` is ambiguous. Use `N40; W74,250` for 74.25° west, or
`N40 W74 250m` for 74° west with altitude. For decimal commas with altitude,
use `31,5; 29,5; 100m`.
Convert feet or kilometres to metres before pasting a numeric triple.

When both orders of an unlabeled pair are valid, GeoSwap shows both locations.
Equal axes such as `0, 0` give one location. Labels and hemispheres specify the
order, as do WKT and GeoJSON.

## Degrees Decimal Minutes (DDM)

Notation variants only:

- `40° 7.38’ , -74° 7.38’`
- `40° 7.38, -74° 7.38`
- `N 40 7.38 W 74 7.38`
- `40° 7.38, -74° 7.38, 250`

## Degrees Minutes Seconds (DMS)

Notation variants only:

- `40° 7´ 22.8" N 74° 7´ 22.8" W`
- `N40°7’22.8, W74°7’22.8"`
- `40°7’22.8"N, 74°7’22.8"W`
- `40 7 22.8, -74 7 22.8`
- `40:7:23N,74:7:23W`
- `40:7:22.8N 74:7:22.8W`
- `40°7’23"N 74°7’23"W`
- `40°7’23" -74°7’23"`
- `40d 7’ 23" N 74d 7’ 23" W`
- `40°7’22.8"N, 74°7’22.8"W 250m`
- `31d08m03.12sN 29d58m45.84sE`

In d/m/s notation, a lowercase `s` on both values marks seconds. A separate
hemisphere can follow it, as in `03.12sN`. In `31d08m03.12s 29d58m45.84e`,
the two suffixes indicate south and east. The same applies when the
longitude starts with its direction, as in `31d08m03.12S E 29d58m45.84`.

## Distinct formats (own parsers/formatters)

### Packed DDM

No separators; DDMM.mmmm + hemisphere concatenation.

- `4007.38N7407.38W`
- `4025.0999N7438.4668W`
- `07438.4668W4025.0999N`

### Packed DMS

No separators; DDMMSS.sss + hemisphere concatenation.

- `400722.8N740722.8W`
- `402505.994N743828.008W`
- `0402505.995E743828.007S`

## UTM (Universal Transverse Mercator)

Zone and hemisphere or latitude band, then easting and northing in meters.
The zone and letter can also follow the easting and northing.

- `17 N 589138.14 4477813.19`
- `17 N 589138 4477813`
- `18 S 584419 4511486`
- `554577,4183342,10S`
- `554577.25, 4183342.75, 10 S`

GeoSwap writes `N` and `S` for the hemisphere. In `11S 300891 3719717`,
`S` can also mean latitude band S, which runs from 32° N up to 40° N.
The converter shows the southern reading first and offers the northern
reading when it lies in that band. Band N and hemisphere N give the same
location, so they never produce two readings.

## MGRS (Military Grid Reference System)

Compact or spaced grid reference.

- `33TWN0000410000`
- `33T WN 00004 10000`
- `17TNE8913847781`

## UPS (Universal Polar Stereographic) and polar MGRS

Polar zone (`A`, `B`, `Y`, `Z`) + easting + northing, or polar MGRS. Covers
north of 84°N and south of 80°S.

- `Z 2426773mE 1530125mN`
- `Z 2106113.16 1398202.34`
- `ZAH0000000000`
- `Y ZB 03545 52981`

## USNG (U.S. National Grid)

Spaced MGRS variant.

- `17T NE 89138 47781`
- `11S MT 82464 75207`

## Maidenhead Locator

Alternating letters/numbers, 4–14 chars.

- `FN00aa`
- `FN00aa12bc`
- `FN00aa12bc34de`

## Coordinate links

Links specify latitude first and produce a single DD reading. GeoSwap reads
coordinates locally without opening the link or resolving shortened URLs.

- [Geographic URIs](https://www.rfc-editor.org/rfc/rfc5870.html) such as
  `geo:37.423021,-122.083739,25;u=10` may include altitude in meters.
  GeoSwap accepts WGS 84 and ignores the optional uncertainty.
- [Google Maps](https://developers.google.com/maps/documentation/urls/get-started)
  links can supply `q`, `query`, `ll`, or `center` coordinate pairs,
  such as `https://www.google.com/maps?q=37.423021,-122.083739`.
  A place pin (`!3d…!4d…`) takes precedence over its viewport. A plain
  `/maps/@lat,lng,zoom` frame also works.
- [Apple Maps](https://developer.apple.com/documentation/mapkit/unified-map-urls)
  links can supply `coordinate`, `center`, `ll`, or a coordinate pair in `q`.
  For example, `https://maps.apple.com/frame?center=38.875270%2C-77.007590`.

## ECEF (Earth-Centered, Earth-Fixed)

Three large numbers (X, Y, Z in meters).

- `1113194.91 -4841695.21 4078625.30`
- `1113194.91, -4841695.21, 4078625.30`

## Geohash

Base32 geohash string (1–12 chars).

- `dr5ru7k28f`
- `u4pruydq`

Some Geohashes also spell a valid coordinate with two directions, such as
`40N74W`. Auto-detection gives in-range degrees and packed coordinates
priority. Select Geohash explicitly to read the string as a Geohash.

## Open Location Code / Plus Code

Full Open Location Code with a `+` separator. Short Plus Codes need a nearby
reference location and are not parsed by `parseUniversal`.

- `7FG49QCJ+2V`
- `849VCWC8+Q48`

## GARS (Global Area Reference System)

Zone + latitude band + optional quadrant/keypad.

- `213LX17`
- `213LX`

## GEOREF (World Geographic Reference System)

15° cells subdivided to minutes.

- `PGAM16281221`
- `PGAM1628`

## GeoJSON Point

JSON Point (lng, lat) with optional altitude.

- `{"type":"Point","coordinates":[-79.982,40.446]}`
- `{"type":"Point","coordinates":[-79.982,40.446,250]}`
- `{"geometry":{"coordinates":[-79.982,40.446,250],"type":"Point"},"properties":{},"type":"Feature"}`
- `{"geometry":{"coordinates":[-79.982,40.446],"type":"Point"},"properties":{},"type":"Feature"}`

## WKT Point

WKT Point (lng lat) with optional altitude.

- `POINT(-79.982 40.446)`
- `POINT Z (-79.982 40.446 250)`
