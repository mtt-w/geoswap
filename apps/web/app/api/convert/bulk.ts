import {
  bulkOutputFormats,
  MAX_FILE_BYTES,
  MAX_REQUEST_BYTES,
  ROW_CAP,
  type BulkOutputFormat
} from '@/lib/bulk/constants'
import { convertRows } from '@/lib/bulk/convertRows'
import { filterErrorRows } from '@/lib/bulk/filterErrorRows'
import { parseBulkOptions } from '@/lib/bulk/options'
import { parseInput } from '@/lib/bulk/parseInput'
import { toCsv, toGeoJson } from '@/lib/bulk/serialize'
import { BulkError } from '@/lib/bulk/types'
import { withCors } from '@/lib/cors.server'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { basicPrecisionPresets } from '@geoswap/core'

import type { Route } from './+types/bulk'

export { MAX_REQUEST_BYTES, ROW_CAP }
export const MAX_BYTES = MAX_FILE_BYTES

const errorResponse = (error: BulkError) =>
  withCors(
    Response.json(
      { error: { code: error.code, message: error.message, ...error.detail } },
      { status: error.status }
    )
  )

const outputFormatFor = (request: Request): BulkOutputFormat => {
  const output = new URL(request.url).searchParams.get('output')

  if (
    typeof output !== 'string' ||
    !bulkOutputFormats.includes(output as BulkOutputFormat)
  ) {
    throw new BulkError(
      'invalid_request',
      'Choose CSV or GeoJSON as the output file type.',
      422
    )
  }

  return output as BulkOutputFormat
}

// formData() throws a TypeError for a body that is not multipart (JSON, or a
// missing or wrong Content-Type). That is a client mistake, not a server fault.
const parseMultipart = async (
  source: Request | Response
): Promise<FormData> => {
  try {
    return await source.formData()
  } catch {
    throw new BulkError(
      'invalid_request',
      'Expected a multipart/form-data upload with a file and an options field.',
      422
    )
  }
}

const readBoundedFormData = async (request: Request): Promise<FormData> => {
  if (!request.body) return parseMultipart(request)

  const reader = request.body.getReader()
  let buffer = new Uint8Array(64 * 1024)
  let bytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const nextBytes = bytes + value.byteLength
      if (nextBytes > MAX_REQUEST_BYTES) {
        throw new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
      }

      if (nextBytes > buffer.length) {
        const expanded = new Uint8Array(
          Math.min(MAX_REQUEST_BYTES, Math.max(nextBytes, buffer.length * 2))
        )
        expanded.set(buffer.subarray(0, bytes))
        buffer = expanded
      }
      buffer.set(value, bytes)
      bytes = nextBytes
    }
  } catch (error) {
    // Stop reading immediately; cancellation failures must not hide the 413.
    await reader.cancel(error).catch(() => undefined)
    throw error
  } finally {
    reader.releaseLock()
  }

  // Only hand a bounded body to the multipart parser, which buffers its input.
  return parseMultipart(
    new Response(new Blob([buffer.subarray(0, bytes)]), {
      headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' }
    })
  )
}

export function safeDownloadStem(filename: string): string {
  const basename = filename.split(/[\\/]/).pop() ?? ''
  const stem = basename.replace(/\.[^.]+$/, '')
  const safe = stem
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120)

  return /[A-Za-z0-9]/.test(safe) ? safe : 'coordinates'
}

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env

  if (!(await isAuthEnabled(env, request))) {
    return withCors(new Response(null, { status: 404 }))
  }

  try {
    await requireTier(request, env, 'pro')
  } catch (response) {
    // requireTier throws a Response; add CORS so the extension can read it later.
    if (response instanceof Response) return withCors(response)

    // Anything else (e.g. the database is unreachable) is a server fault, not
    // an auth failure. Keep it inside the JSON + CORS error contract so
    // cross-origin callers can read it instead of seeing a CORS failure.
    console.error('Bulk conversion account check failed', response)

    return errorResponse(
      new BulkError(
        'account_check_failed',
        'Could not verify your account right now. Try again shortly.',
        503
      )
    )
  }

  // Cheap rejection before the body is buffered.
  const declaredLength = Number(request.headers.get('Content-Length') ?? '0')

  if (declaredLength > MAX_REQUEST_BYTES) {
    return errorResponse(
      new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    )
  }

  try {
    const output = outputFormatFor(request)
    const form = await readBoundedFormData(request)
    const file = form.get('file')
    const rawOptions = form.get('options')

    if (!(file instanceof File) || typeof rawOptions !== 'string') {
      throw new BulkError(
        'invalid_request',
        'Expected a file and an options field.',
        422
      )
    }

    if (file.size > MAX_FILE_BYTES) {
      throw new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    }

    const options = parseBulkOptions(rawOptions)
    const text = await file.text()
    const parsed = parseInput(text, {
      fileType: options.fileType,
      csvMapping: options.csvMapping
    })

    if (parsed.rows.length > ROW_CAP) {
      throw new BulkError(
        'row_cap_exceeded',
        `This file has ${parsed.rows.length.toLocaleString()} rows; the limit is ${ROW_CAP.toLocaleString()}.`,
        413,
        { cap: ROW_CAP, rows: parsed.rows.length }
      )
    }

    const convertedRows = convertRows(parsed, {
      order: options.order,
      formats: options.formats,
      precision: options.precision,
      padDecimals: options.padDecimals
    })
    const rows = filterErrorRows(convertedRows, options.errorRows)

    const stem = safeDownloadStem(file.name)

    if (output === 'geojson') {
      return withCors(
        Response.json(toGeoJson(rows, parsed.headers, options.formats), {
          headers: {
            'Content-Type': 'application/geo+json',
            'Content-Disposition': `attachment; filename="${stem}-converted.geojson"`
          }
        })
      )
    }

    return withCors(
      new Response(
        toCsv(rows, parsed.headers, options.formats, {
          decimalPrecision: basicPrecisionPresets[options.precision].decimal,
          padDecimals: options.padDecimals
        }),
        {
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${stem}-converted.csv"`
          }
        }
      )
    )
  } catch (error) {
    if (error instanceof BulkError) return errorResponse(error)

    return errorResponse(
      new BulkError('conversion_failed', 'Could not convert this file.', 500)
    )
  }
}
