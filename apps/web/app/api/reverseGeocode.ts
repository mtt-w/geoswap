import { cloudflareContext } from '@/lib/cloudflare.server'
import { withCors } from '@/lib/cors.server'
import { createDb } from '@/lib/db.server'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { pointFromSearchParams } from '@/lib/geocode/keys'
import { geocoderFor } from '@/lib/geocode/provider.server'
import { reverseGeocode } from '@/lib/geocode/reverseGeocode.server'
import { createGeocodeStore } from '@/lib/geocode/store.server'
import {
  GeocodeError,
  locationDetails,
  type GeoPoint,
  type LocationDetail
} from '@/lib/geocode/types'
import { logServerError } from '@/lib/logError.server'

import type { Route } from './+types/reverseGeocode'

const errorResponse = (error: GeocodeError) =>
  withCors(
    Response.json(
      { error: { code: error.code, message: error.message, ...error.detail } },
      { status: error.status }
    )
  )

const invalidRequest = (message: string) =>
  new GeocodeError('invalid_request', message, 422)

export function parseReverseRequest(url: URL): {
  point: GeoPoint
  detail: LocationDetail
} {
  const point = pointFromSearchParams(url.searchParams)

  const detail = url.searchParams.get('detail') ?? 'locality'

  if (!locationDetails.includes(detail as LocationDetail)) {
    throw invalidRequest(`Unsupported detail "${detail.slice(0, 32)}".`)
  }

  return { point, detail: detail as LocationDetail }
}

export async function loader({ request, url, context }: Route.LoaderArgs) {
  const env = context.get(cloudflareContext).env

  if (!(await isAuthEnabled(env, request))) {
    return withCors(new Response(null, { status: 404 }))
  }

  let user: Awaited<ReturnType<typeof requireTier>>
  try {
    user = await requireTier(request, env, 'pro')
  } catch (response) {
    if (response instanceof Response) return withCors(response)

    logServerError(response, { event: 'Location lookup account check failed' })
    return errorResponse(
      new GeocodeError(
        'account_check_failed',
        'Could not verify your account right now. Try again shortly.',
        503
      )
    )
  }

  try {
    const { point, detail } = parseReverseRequest(url)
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
    logServerError(error, { event: 'Location lookup failed', userId: user.id })
    return errorResponse(
      new GeocodeError(
        'lookup_failed',
        'Could not look up this location. Try again shortly.',
        500
      )
    )
  }
}
