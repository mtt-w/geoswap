# Changelog

## 1.0.1 (2026-12-23)

- Fixed packed DMS and DDM in whole seconds or minutes, such as `402646N0795856W`, being read as a Geohash.
- Corrected the README: `convertCoordinate` returns a result object, not a string.
- Added runtime requirements, bundle size notes and precision options to the README.

## 1.0.0 (2026-12-23)

- First release: parsing and conversion, projections, offline country lookup, bulk files, and reverse geocoding.
