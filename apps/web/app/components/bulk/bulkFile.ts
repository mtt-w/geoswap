import { bulkOutputFormats, type BulkOutputFormat } from '@/lib/bulk/constants'
import Papa from 'papaparse'

export type BulkInputFileType = 'csv' | 'geojson'

export interface BulkFileInspection {
  fileType: BulkInputFileType
  headers: string[]
  sampleRows: Record<string, string>[]
}

export const bulkFileAccept: Record<string, string[]> = {
  'text/csv': ['.csv'],
  'text/plain': ['.txt'],
  'application/json': ['.json', '.geojson'],
  'application/geo+json': ['.geojson']
}

export function bulkInputFileType(filename: string): BulkInputFileType | null {
  if (/\.(geo)?json$/i.test(filename)) return 'geojson'
  if (/\.(csv|txt)$/i.test(filename)) return 'csv'
  return null
}

export function recommendedCoordinateColumn(headers: string[]): string {
  return (
    headers.find((header) =>
      /coord|location|position|latlon|lat.?lng|lng.?lat/i.test(header)
    ) ??
    headers[0] ??
    ''
  )
}

export function recommendedSeparateColumns(headers: string[]): {
  latitudeColumn: string
  longitudeColumn: string
  altitudeColumn: string
} {
  const normalized = headers.map((header) => ({
    header,
    key: header.toLowerCase().replace(/[^a-z0-9]/g, '')
  }))
  const find = (patterns: RegExp[]) => {
    for (const pattern of patterns) {
      const match = normalized.find(({ key }) => pattern.test(key))

      if (match) return match.header
    }

    return ''
  }

  return {
    latitudeColumn: find([/^lat$/, /^latitude$/, /^y$/]),
    longitudeColumn: find([/^lng$/, /^lon$/, /^long$/, /^longitude$/, /^x$/]),
    altitudeColumn: find([
      /^alt$/,
      /^altitude$/,
      /^elev$/,
      /^elevation$/,
      /^height$/,
      /^z$/
    ])
  }
}

export async function inspectBulkFile(file: File): Promise<BulkFileInspection> {
  const fileType = bulkInputFileType(file.name)

  if (!fileType) {
    throw new Error('Choose a CSV, TXT, JSON, or GeoJSON file.')
  }

  if (fileType === 'geojson') {
    return { fileType, headers: [], sampleRows: [] }
  }

  const text = await file.slice(0, 64_000).text()
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    delimiter: '',
    transformHeader: (header) => header.trim(),
    preview: 5
  })
  const headers = parsed.meta.fields ?? []

  if (headers.length === 0 || headers.every((header) => !header)) {
    throw new Error('This CSV does not contain a readable header row.')
  }

  return {
    fileType,
    headers,
    sampleRows: parsed.data
  }
}

export function bulkDownloadName(
  filename: string,
  output: BulkOutputFormat
): string {
  const stem = filename.replace(/\.[^.]+$/, '') || 'coordinates'
  const extension = output === 'geojson' ? 'geojson' : 'csv'

  return `${stem}-converted.${extension}`
}

export function isBulkOutputFormat(value: string): value is BulkOutputFormat {
  return bulkOutputFormats.includes(value as BulkOutputFormat)
}
