/**
 * Core types for the universal coordinate parser
 */

export type ErrorCode =
  | 'EMPTY_INPUT' // No input provided
  | 'INVALID_FORMAT' // Could not detect any valid format
  | 'OUT_OF_RANGE' // Values outside valid bounds
  | 'AMBIGUOUS_FORMAT' // Could match multiple formats (rare)
  | 'ALTITUDE_NOT_ALLOWED' // Altitude provided for UTM/MGRS/USNG
  | 'POLAR_NOT_SUPPORTED' // Unused: polar points convert through UPS

// Which value the input gave first: latitude or longitude.
export type CoordinateOrder = 'lat,lng' | 'lng,lat'

// The same order named by map axes: 'yx' is latitude first, 'xy' longitude first.
export type AxisOrder = 'xy' | 'yx'

export interface ParseError {
  code: ErrorCode
  message: string
}

export interface DecimalCoordinate {
  lat: number // -90 to 90
  lng: number // -180 to 180
  altitude?: number // meters above WGS84 ellipsoid
}

export interface DDMCoordinate {
  lat: string // "40° 26.760' N"
  lng: string // "79° 58.920' W"
}

export interface DMSCoordinate {
  lat: string // "40° 26' 45.60\" N"
  lng: string // "79° 58' 55.20\" W"
}

export interface ECEFCoordinate {
  x: number // meters
  y: number // meters
  z: number // meters
}

export interface GeoJSONPointGeometry {
  type: 'Point'
  coordinates: [number, number] | [number, number, number] // [lng, lat] or [lng, lat, alt]
}

export interface GeoJSONPointFeature {
  type: 'Feature'
  geometry: GeoJSONPointGeometry
  properties: Record<string, unknown> | null
}

export type GeoJSONPoint = GeoJSONPointGeometry | GeoJSONPointFeature

export interface ConversionOutput {
  detectedFormat: CoordinateFormat // Format that was detected from input
  order?: CoordinateOrder // Coordinate order (for DD/DDM/DMS formats)
  decimal: DecimalCoordinate
  ddm: DDMCoordinate
  dms: DMSCoordinate
  packedDdm: string // "DDMM.mmmNDDDMM.mmmW"
  packedDms: string // "DDMMSS.sssNDDDMMSS.sssW"
  utm: string // "17 N 589138.14 4477813.19"
  mgrs: string // "17TNE8913847781" (compact)
  usng: string // "17T NE 89138 47781" (spaced)
  maidenhead: string // "FN00aa12bc34de" (14 chars)
  ecef: ECEFCoordinate
  geohash: string // "dr5ru7k28f" (10 chars)
  plusCode: string // "8FVC9G8F+6X" (Open Location Code / Plus Code)
  gars: string // "213LX17"
  georef: string // "PGAM16281221"
  geojson: GeoJSONPoint
  wkt: string // "POINT(-79.982 40.446)" or "POINT Z (-79.982 40.446 250)"
}

export interface PrecisionOptions {
  decimal?: number // Decimal places for DD (default: 6)
  ddm?: number // Decimal places for DDM minutes (default: 3)
  utm?: number // Decimal places for UTM easting/northing (default: 2)
  mgrs?: number // Grid precision digits for MGRS/USNG (2|4|6|8|10, default: 10)
  georef?: 4 | 6 | 8 // Total GEOREF minute digits (default: 8)
  geohash?: number // Geohash length 1-15 (default: 10)
  plusCode?: number // Plus Code length 2|4|6|8|10-15 (default: 10)
  maidenhead?: number // Maidenhead length 4|6|8|10|12|14 (default: 10)
  dms?: number // Decimal places for DMS seconds (default: 3)
  ecef?: number // Decimal places for displaying ECEF X/Y/Z (default: 2)
  padDecimals?: boolean // Preserve trailing zeroes in formatted decimal values (default: false)
  preserveAltitude?: boolean // Preserve altitude/elevation in altitude-aware outputs (default: true)
}

export interface AmbiguousResult {
  detectedFormat: CoordinateFormat // Format that was detected from input
  interpretations: [
    { order: 'lat,lng' } & ConversionOutput,
    { order: 'lng,lat' } & ConversionOutput
  ]
}

// UTM band S is a different convention, independent of axis order.
// Keep the hemisphere reading at the top level for existing consumers.
type WithUtmBand<T> = T & { utmBandAlternative?: T }

export type ParseResult =
  | WithUtmBand<ConversionOutput>
  | AmbiguousResult
  | { error: ParseError }

export type OutputCoordinateFormat = Exclude<CoordinateFormat, 'Unknown'>

export interface FormattedOutput {
  detectedFormat: CoordinateFormat // Format that was detected from input
  order?: CoordinateOrder // Coordinate order (for DD/DDM/DMS formats)
  value: string // Coordinate in the requested output format
}

export interface AmbiguousFormattedResult {
  detectedFormat: CoordinateFormat // Format that was detected from input
  interpretations: [
    { order: 'lat,lng' } & FormattedOutput,
    { order: 'lng,lat' } & FormattedOutput
  ]
}

export type ConvertResult =
  | WithUtmBand<FormattedOutput>
  | AmbiguousFormattedResult
  | { error: ParseError }

export type CoordinateFormat =
  | 'DD' // Decimal Degrees
  | 'DDM' // Degrees Decimal Minutes
  | 'DMS' // Degrees Minutes Seconds
  | 'DDM_PACKED' // Packed Degrees Decimal Minutes
  | 'DMS_PACKED' // Packed Degrees Minutes Seconds
  | 'UTM' // Universal Transverse Mercator
  | 'MGRS' // Military Grid Reference System
  | 'USNG' // U.S. National Grid
  | 'Maidenhead' // Maidenhead Locator
  | 'ECEF' // Earth-Centered, Earth-Fixed
  | 'Geohash' // Geohash
  | 'PlusCode' // Open Location Code / Plus Code
  | 'GARS' // Global Area Reference System
  | 'GEOREF' // World Geographic Reference System
  | 'GeoJSON' // GeoJSON Point
  | 'WKT' // Well-Known Text Point
  | 'Unknown'
