export const ROW_CAP = 10_000

export const bulkOutputFormats = ['csv', 'geojson'] as const
export const errorRowModes = ['all', 'failed-inputs', 'none'] as const
export type ErrorRowMode = (typeof errorRowModes)[number]
export const coordinateOutputOrders = ['yx', 'xy'] as const
export const orderedPairFormats = ['DD', 'DMS', 'DDM', 'PDDM', 'PDMS'] as const

export type BulkOutputFormat = (typeof bulkOutputFormats)[number]
export type CoordinateOutputOrder = (typeof coordinateOutputOrders)[number]
export type OrderedPairFormat = (typeof orderedPairFormats)[number]

interface DecodedFormat {
  format: string
  outputOrder?: CoordinateOutputOrder
}

export interface FormatColumn {
  key: string
  label: string
}

const orderedPairFormatSet = new Set<string>(orderedPairFormats)

export const isOrderedPairFormat = (
  format: string
): format is OrderedPairFormat => orderedPairFormatSet.has(format)

export const formatColumnKey = (
  format: string,
  order?: CoordinateOutputOrder
) => (order ? `${format}:${order}` : format)

export const formatToken = (format: string, order?: CoordinateOutputOrder) =>
  order ? `${format}_${order.toUpperCase()}` : format

export const decodeFormatToken = (token: string): DecodedFormat => {
  for (const format of orderedPairFormats) {
    for (const outputOrder of coordinateOutputOrders) {
      if (token === formatToken(format, outputOrder)) {
        return { format, outputOrder }
      }
    }
  }

  return { format: token }
}

export const formatColumnLabel = (
  format: string,
  order?: CoordinateOutputOrder
) => {
  if (order === 'yx') return `${format} - Latitude, Longitude`
  if (order === 'xy') return `${format} - Longitude, Latitude`
  return format
}

export const formatColumnsFor = (formats: string[]): FormatColumn[] =>
  formats.map((token) => {
    const { format, outputOrder } = decodeFormatToken(token)

    return {
      key: formatColumnKey(format, outputOrder),
      label: formatColumnLabel(format, outputOrder)
    }
  })

/** Header for the single column a plain-text coordinate list becomes. */
export const TXT_COORDINATE_COLUMN = 'coordinate'
