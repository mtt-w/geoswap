import { inFormatOrder } from '@/components/landing/heroConverterState'
import { buildConversionRows, parseUniversal } from '@geoswap/core'
import type { ConversionRow } from '@geoswap/core'

// Every notation of the Great Pyramid of Giza, generated from real core
// output at module load so the Formats table can never drift from the parser.
export const buildGizaRows = (): ConversionRow[] => {
  const result = parseUniversal('29.9794 N, 31.1342 E')
  if ('error' in result || 'interpretations' in result) return []
  const point = result.geojson
  const geometry = point.type === 'Feature' ? point.geometry : point
  return inFormatOrder(buildConversionRows(result)).map((row) =>
    row.abbr === 'JSON' ? { ...row, value: JSON.stringify(geometry) } : row
  )
}

export const gizaRows = buildGizaRows()
