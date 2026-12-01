import type {
  AxisOrder,
  ConversionOutput,
  CoordinateFormat
} from '@geoswap/core'

/**
 * Get format display label with coordinate order when applicable
 */
export function getFormatLabel(
  detectedFormat: CoordinateFormat,
  format: AxisOrder
): string {
  const orderText =
    format === 'xy' ? 'Longitude, Latitude' : 'Latitude, Longitude'

  switch (detectedFormat) {
    case 'DD':
      return `DD: ${orderText}`
    case 'DDM':
      return `DDM: ${orderText}`
    case 'DMS':
      return `DMS: ${orderText}`
    case 'DDM_PACKED':
      return 'Packed DDM'
    case 'DMS_PACKED':
      return 'Packed DMS'
    case 'UTM':
      return 'UTM'
    case 'MGRS':
      return 'MGRS'
    case 'USNG':
      return 'USNG'
    case 'Maidenhead':
      return 'Maidenhead'
    case 'Geohash':
      return 'Geohash'
    case 'PlusCode':
      return 'Plus Code'
    case 'GARS':
      return 'GARS'
    case 'GEOREF':
      return 'GEOREF'
    case 'ECEF':
      return 'ECEF'
    case 'GeoJSON':
      return 'GeoJSON'
    case 'WKT':
      return 'WKT'
    default:
      return orderText
  }
}

/**
 * Get normalized/cleaned up value based on detected format
 */
export function getNormalizedValue(
  interpretation: ConversionOutput,
  detectedFormat: CoordinateFormat,
  format: AxisOrder,
  inputValue: string
): string {
  const {
    decimal,
    ddm,
    dms,
    packedDdm,
    packedDms,
    utm,
    mgrs,
    usng,
    maidenhead,
    ecef,
    geohash,
    plusCode,
    gars,
    georef,
    geojson,
    wkt
  } = interpretation

  switch (detectedFormat) {
    case 'DD':
      return format === 'xy'
        ? `${decimal.lng}, ${decimal.lat}`
        : `${decimal.lat}, ${decimal.lng}`
    case 'DDM':
      return format === 'xy'
        ? `${ddm.lng}, ${ddm.lat}`
        : `${ddm.lat}, ${ddm.lng}`
    case 'DMS':
      return format === 'xy'
        ? `${dms.lng}, ${dms.lat}`
        : `${dms.lat}, ${dms.lng}`
    case 'DDM_PACKED':
      return packedDdm
    case 'DMS_PACKED':
      return packedDms
    case 'UTM':
      return utm
    case 'MGRS':
      return mgrs
    case 'USNG':
      return usng
    case 'Maidenhead':
      return maidenhead
    case 'Geohash':
      return geohash
    case 'PlusCode':
      return plusCode
    case 'GARS':
      return gars
    case 'GEOREF':
      return georef
    case 'ECEF':
      return `${ecef.x.toFixed(2)}, ${ecef.y.toFixed(2)}, ${ecef.z.toFixed(2)}`
    case 'GeoJSON':
      return JSON.stringify(geojson)
    case 'WKT':
      return wkt
    default:
      return inputValue
  }
}
