// A projected coordinate system GeoSwap can convert to.
export interface CrsDefinition {
  // The EPSG code.
  code: number
  // EPSG's name, such as "OSGB36 / British National Grid".
  name: string
  // A short place name for the picker, such as "United Kingdom".
  region: string
  // Easting and northing are in metres, US survey feet or international feet.
  units: 'm' | 'ftUS' | 'ft'
  // EPSG's area of use: west, south, east, north in degrees. West is greater
  // than east where the area crosses the antimeridian.
  bounds: readonly [number, number, number, number]
  // The stated accuracy of the datum shift from WGS 84, in metres: 0 for a
  // system on WGS 84, null where EPSG doesn't give one.
  accuracy: number | null
  // The proj4 definition, with the datum shift as +towgs84.
  proj4: string
}
