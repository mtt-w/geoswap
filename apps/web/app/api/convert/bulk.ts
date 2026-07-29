import { convertRows } from '@/lib/bulk/convertRows'
import { parseInput } from '@/lib/bulk/parseInput'
import { toCsv, toGeoJson } from '@/lib/bulk/serialize'
import { BulkError, type OrderMode } from '@/lib/bulk/types'
import { withCors } from '@/lib/cors.server'
import { requireTier } from '@/lib/entitlements.server'

import type { Route } from './+types/bulk'

export const ROW_CAP = 10_000
export const MAX_BYTES = 10 * 1024 * 1024

interface BulkOptions {
  fileType: 'csv' | 'geojson'
  coordinateColumn?: string
  order: OrderMode
  formats: string[]
}

const errorResponse = (error: BulkError) =>
  withCors(
    Response.json(
      { error: { code: error.code, message: error.message, ...error.detail } },
      { status: error.status }
    )
  )

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env

  try {
    await requireTier(request, env, 'pro')
  } catch (response) {
    // requireTier throws a Response; add CORS so the extension can read it later.
    if (response instanceof Response) return withCors(response)
    throw response
  }

  // Cheap rejection before the body is buffered.
  const declaredLength = Number(request.headers.get('Content-Length') ?? '0')

  if (declaredLength > MAX_BYTES) {
    return errorResponse(
      new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    )
  }

  try {
    const form = await request.formData()
    const file = form.get('file')
    const rawOptions = form.get('options')

    if (!(file instanceof File) || typeof rawOptions !== 'string') {
      throw new BulkError(
        'invalid_request',
        'Expected a file and an options field.',
        422
      )
    }

    const text = await file.text()

    // Re-check: a chunked upload can omit Content-Length entirely.
    if (new Blob([text]).size > MAX_BYTES) {
      throw new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    }

    const options = JSON.parse(rawOptions) as BulkOptions
    const parsed = parseInput(text, {
      fileType: options.fileType,
      coordinateColumn: options.coordinateColumn
    })

    if (parsed.rows.length > ROW_CAP) {
      throw new BulkError(
        'row_cap_exceeded',
        `This file has ${parsed.rows.length.toLocaleString()} rows; the limit is ${ROW_CAP.toLocaleString()}.`,
        413,
        { cap: ROW_CAP, rows: parsed.rows.length }
      )
    }

    const rows = convertRows(parsed, {
      order: options.order,
      formats: options.formats
    })

    const wantsGeoJson =
      new URL(request.url).searchParams.get('output') === 'geojson'
    const stem = file.name.replace(/\.[^.]+$/, '') || 'coordinates'

    if (wantsGeoJson) {
      return withCors(
        Response.json(toGeoJson(rows, options.formats), {
          headers: {
            'Content-Type': 'application/geo+json',
            'Content-Disposition': `attachment; filename="${stem}-converted.geojson"`
          }
        })
      )
    }

    return withCors(
      new Response(toCsv(rows, parsed.headers, options.formats), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${stem}-converted.csv"`
        }
      })
    )
  } catch (error) {
    if (error instanceof BulkError) return errorResponse(error)

    return errorResponse(
      new BulkError('conversion_failed', 'Could not convert this file.', 500)
    )
  }
}
