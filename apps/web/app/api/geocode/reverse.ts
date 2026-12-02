import { withCors } from '@/lib/cors.server'
import { createDb } from '@/lib/db.server'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { isValidPoint } from '@/lib/geocode/keys'
import { geocoderFor } from '@/lib/geocode/provider.server'
import { reverseGeocode } from '@/lib/geocode/reverseGeocode.server'
import { createGeocodeStore } from '@/lib/geocode/store.server'
import {
  GeocodeError,
  locationDetails,
  type GeoPoint,
  type LocationDetail
} from '@/lib/geocode/types'

import type { Route } from './+types/reverse'

const errorResponse = (error: GeocodeError) =>
  withCors(
    Response.json(
      { error: { code: error.code, message: error.message, ...error.detail } },
      { status: error.status }
    )
  )

const invalidRequest = (message: string) =>
  new GeocodeError('invalid_request', message, 422)

// Number('') is 0, so an empty parameter must be rejected explicitly.
const coordinateParam = (params: URLSearchParams, name: string) => {
  const raw = params.get(name)?.trim()
  return raw ? Number(raw) : Number.NaN
}

export function parseReverseRequest(url: URL): {
  point: GeoPoint
  detail: LocationDetail
} {
  const point = {
    lat: coordinateParam(url.searchParams, 'lat'),
    lon: coordinateParam(url.searchParams, 'lon')
  }

  if (!isValidPoint(point)) {
    throw invalidRequest(
      'Give lat between -90 and 90 and lon between -180 and 180.'
    )
  }

  const detail = url.searchParams.get('detail') ?? 'locality'

  if (!locationDetails.includes(detail as LocationDetail)) {
    throw invalidRequest(`Unsupported detail "${detail.slice(0, 32)}".`)
  }

  return { point, detail: detail as LocationDetail }
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const env = context.cloudflare.env

  if (!(await isAuthEnabled(env, request))) {
    return withCors(new Response(null, { status: 404 }))
  }

  let user: Awaited<ReturnType<typeof requireTier>>
  try {
    user = await requireTier(request, env, 'pro')
  } catch (response) {
    if (response instanceof Response) return withCors(response)

    console.error('Location lookup account check failed', response)
    return errorResponse(
      new GeocodeError(
        'account_check_failed',
        'Could not verify your account right now. Try again shortly.',
        503
      )
    )
  }

  try {
    const { point, detail } = parseReverseRequest(new URL(request.url))
    const result = await reverseGeocode(
      {
        store: createGeocodeStore(createDb(env)),
        geocoder: geocoderFor(detail, env)
      },
      { userId: user.id, tier: user.tier },
      point,
      detail
    )

    // Private: the usage count belongs to this user.
    return withCors(
      Response.json(result, {
        headers: { 'Cache-Control': 'private, max-age=86400' }
      })
    )
  } catch (error) {
    if (error instanceof GeocodeError) return errorResponse(error)

    // Never log the coordinates: the error alone is enough to debug.
    console.error('Location lookup failed', error)
    return errorResponse(
      new GeocodeError(
        'lookup_failed',
        'Could not look up this location. Try again shortly.',
        500
      )
    )
  }
}
