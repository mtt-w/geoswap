# Changelog

## 1.0.3 (2026-12-24)

- Fixed Geohashes ending in a digit and `d`, such as `1ku0gu2r6d`, being read as degrees. Most returned a wrong location instead of an error.
- Fixed UTM, MGRS and USNG input in latitude band D, such as `31D EF 72571 52582`, being rejected.

## 1.0.2 (2026-12-24)

- Corrected GEOREF parsing and formatting so the complete longitude minutes precede the latitude minutes. For 0.125° N, 0.25° E, the default output is now `NGAA15000750`. The `georef` option accepts 4, 6 or 8 digits. Grid center and corner conventions are unchanged.
- Preserved both valid axis orders for coordinates pasted with surrounding text or punctuation. Identical locations now produce one reading.
- Added semicolon separators and decimal commas, including `31,5; 29,5`. Unclear comma placement returns `AMBIGUOUS_FORMAT`.
- Fixed detection of compact degrees such as `40N74W`, distinguished DMS seconds from south, and kept altitude separate in inputs such as `N40,W74,250`. Altitudes marked `ft` or `km` now return an error.
- Added offline parsing of `geo:` URIs and Google Maps and Apple Maps links containing coordinates.
- Accepted easting-first UTM input. When `S` can mean either a hemisphere or a latitude band, both conversion APIs keep the hemisphere reading first and expose the other reading in `utmBandAlternative`.

**Regenerate any fractional-minute GEOREF references saved from earlier GeoSwap versions** using the original coordinates. The old grouping can form a valid reference to a different location, so GeoSwap cannot reliably identify it.

## 1.0.1 (2026-12-23)

- Fixed packed DMS and DDM in whole seconds or minutes, such as `402646N0795856W`, being read as a Geohash.
- Corrected the README: `convertCoordinate` returns a result object, not a string.
- Added runtime requirements, bundle size notes and precision options to the README.

## 1.0.0 (2026-12-23)

- First release: parsing and conversion, projections, offline country lookup, bulk files, and reverse geocoding.
