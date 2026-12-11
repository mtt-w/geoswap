import {
  bulkOutputFormats,
  MAX_FILE_BYTES,
  type BulkOutputFormat
} from './constants'
import { validateBulkOptions, type BulkOptions } from './options'
import { parseInput } from './parseInput'
import {
  assertWithinRowCap,
  bulkCsv,
  bulkGeoJson,
  convertBulkRows,
  exportedBulkRows
} from './pipeline'
import type { BulkFullResponses } from './results'
import { BulkError } from './types'

export interface BulkRunInput {
  text: string
  options: BulkOptions
  outputs: readonly BulkOutputFormat[]
  fileSize?: number
}

export interface BulkRunResult {
  responses: BulkFullResponses
}

/**
 * Runs the bulk conversion once in the browser and serializes every requested
 * output from that single pass.
 */
export function runBulkTextConversion({
  text,
  options,
  outputs,
  fileSize
}: BulkRunInput): BulkRunResult {
  if (fileSize !== undefined && fileSize > MAX_FILE_BYTES) {
    throw new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
  }

  const uniqueOutputs = [...new Set(outputs)]

  if (
    uniqueOutputs.length === 0 ||
    uniqueOutputs.some((output) => !bulkOutputFormats.includes(output))
  ) {
    throw new BulkError(
      'invalid_request',
      'Choose CSV or GeoJSON as the output file type.',
      422
    )
  }

  const validated = validateBulkOptions(options)
  const parsed = parseInput(text, {
    fileType: validated.fileType,
    csvMapping: validated.csvMapping
  })

  assertWithinRowCap(parsed.rows.length)

  const rows = exportedBulkRows(convertBulkRows(parsed, validated), validated)
  const responses: BulkFullResponses = {}

  if (uniqueOutputs.includes('csv')) {
    responses.csv = bulkCsv(rows, parsed.headers, validated)
  }

  if (uniqueOutputs.includes('geojson')) {
    responses.geojson = JSON.stringify(
      bulkGeoJson(rows, parsed.headers, validated)
    )
  }

  return { responses }
}
