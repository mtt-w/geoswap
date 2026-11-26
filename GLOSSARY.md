# GeoSwap

GeoSwap helps people interpret coordinates and convert them between coordinate
formats.

## Language

**Coordinate conversion**:
Expressing a location in another coordinate format, with both valid
interpretations shown when coordinate order is ambiguous.
_Avoid_: Translation

**Bulk conversion**:
Converting a collection of coordinates from a file while retaining its original
fields.
_Avoid_: Batch conversion

**Conversion preview**:
The expected final conversion output for a sample of uploaded coordinates using
the currently selected bulk parameters.
_Avoid_: Demo results

**Bulk results**:
The results of converting the complete uploaded coordinate dataset.
_Avoid_: Conversion preview

**History**:
A person's saved coordinate lookups, available to revisit across their devices.
_Avoid_: Activity feed, conversion jobs
