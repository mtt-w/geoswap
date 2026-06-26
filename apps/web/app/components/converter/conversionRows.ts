import { formatNumberPrecision } from '@geoswap/core'
import type { ConversionOutput } from '@geoswap/core'

export type AxisOrder = 'xy' | 'yx'

export interface ConverterResultRow {
  label: string
  badge?: string
  value: string
}

const axisBadge = (axisOrder: AxisOrder) =>
  axisOrder === 'yx' ? 'Y, X' : 'X, Y'

const appendAltitude = (value: string, altitude?: number) =>
  altitude === undefined ? value : `${value}, ${altitude}`

const splitPacked = (value: string) => {
  const match = value.match(/^(.*?[NS])\s*(.*?[EW])$/i)
  if (!match) return null
  return { lat: match[1], lng: match[2] }
}

const formatOrderedPair = (
  lat: string,
  lng: string,
  axisOrder: AxisOrder,
  altitude?: number
) =>
  appendAltitude(
    axisOrder === 'yx' ? `${lat}, ${lng}` : `${lng}, ${lat}`,
    altitude
  )

const formatPackedPair = (value: string, axisOrder: AxisOrder) => {
  const parts = splitPacked(value)
  if (!parts) return value
  return axisOrder === 'yx'
    ? `${parts.lat}${parts.lng}`
    : `${parts.lng}${parts.lat}`
}

export const buildConverterResultRows = (
  output: ConversionOutput,
  axisOrder: AxisOrder
): ConverterResultRow[] => {
  const lat = formatNumberPrecision(output.decimal.lat, 6, false)
  const lng = formatNumberPrecision(output.decimal.lng, 6, false)
  const ecef = [output.ecef.x, output.ecef.y, output.ecef.z]
    .map((axis) => formatNumberPrecision(axis, 2, false))
    .join(', ')
  const badge = axisBadge(axisOrder)

  return [
    {
      label: axisOrder === 'yx' ? 'Latitude, Longitude' : 'Longitude, Latitude',
      badge,
      value: formatOrderedPair(lat, lng, axisOrder, output.decimal.altitude)
    },
    {
      label: 'Deg Dec Min (DDM)',
      badge,
      value: formatOrderedPair(
        output.ddm.lat,
        output.ddm.lng,
        axisOrder,
        output.decimal.altitude
      )
    },
    {
      label: 'Deg Min Sec (DMS)',
      badge,
      value: formatOrderedPair(
        output.dms.lat,
        output.dms.lng,
        axisOrder,
        output.decimal.altitude
      )
    },
    {
      label: 'Packed DDM',
      badge,
      value: formatPackedPair(output.packedDdm, axisOrder)
    },
    {
      label: 'Packed DMS',
      badge,
      value: formatPackedPair(output.packedDms, axisOrder)
    },
    { label: 'UTM', value: output.utm },
    { label: 'MGRS', value: output.mgrs },
    { label: 'USNG', value: output.usng },
    { label: 'Maidenhead', value: output.maidenhead },
    { label: 'Geohash', value: output.geohash },
    { label: 'Plus Code', value: output.plusCode },
    { label: 'GARS', value: output.gars },
    { label: 'GEOREF', value: output.georef },
    { label: 'ECEF', badge: 'X, Y, Z', value: ecef },
    { label: 'GeoJSON', value: JSON.stringify(output.geojson) },
    { label: 'WKT', value: output.wkt }
  ]
}
