import { cloudflareContext } from '@/lib/cloudflare.server'
import { createDb } from '@/lib/db.server'
import { isLocationPreviewEnabled } from '@/lib/featureFlags.server'
import { pointFromSearchParams } from '@/lib/geocode/keys'
import {
  isHomepageFetch,
  previewClientIp,
  previewEnvironmentFor,
  verifyPreviewToken
} from '@/lib/geocode/preview.server'
import { geocoderFor } from '@/lib/geocode/provider.server'
import { previewGeocode } from '@/lib/geocode/reverseGeocode.server'
import { createGeocodeStore } from '@/lib/geocode/store.server'
import { GeocodeError } from '@/lib/geocode/types'
import { logServerError } from '@/lib/logError.server'

import type { Route } from './+types/reverseGeocodePreview'

// No CORS headers: unlike the Pro endpoint, this one is for GeoSwap's public
// converter pages only.
const errorResponse = (error: GeocodeError) =>
  Response.json(
    { error: { code: error.code, message: error.message, ...error.detail } },
    { status: error.status }
  )

const forbidden = (message: string) =>
  errorResponse(new GeocodeError('forbidden', message, 403))

// GET /api/reverse-geocode/preview?lat&lon&t — city-level place names for the
// public converter, for visitors who are not signed in. The checks run
// cheapest first: environment and flag, then the request's origin and token,
// then the per-IP rate limit, and only then the database and provider.
export async function loader({ request, url, context }: Route.LoaderArgs) {
  const env = context.get(cloudflareContext).env
  const environment = previewEnvironmentFor(url)

  if (!environment || !(await isLocationPreviewEnabled(env, request))) {
    return new Response(null, { status: 404 })
  }

  if (!isHomepageFetch(request)) {
    return forbidden('Place names are only available on the GeoSwap converter.')
  }

  const ip = previewClientIp(request, environment)
  const secret = env.BETTER_AUTH_SECRET?.trim()
  const token = url.searchParams.get('t') ?? ''

  if (
    !ip ||
    !secret ||
    !(await verifyPreviewToken(secret, token, url.host, ip, new Date()))
  ) {
    return forbidden('Reload the page to see place names.')
  }

  // Fails closed: without the binding there is no per-IP limit.
  const limiter = env.GEOCODE_PREVIEW_LIMITER
  if (!limiter) {
    return errorResponse(
      new GeocodeError(
        'preview_unavailable',
        'Place names are unavailable right now.',
        503
      )
    )
  }

  if (!(await limiter.limit({ key: ip })).success) {
    return errorResponse(
      new GeocodeError(
        'rate_limited',
        'Too many place lookups. Try again in a minute.',
        429
      )
    )
  }

  try {
    const result = await previewGeocode(
      {
        store: createGeocodeStore(createDb(env)),
        geocoder: geocoderFor('locality', env)
      },
      environment,
      pointFromSearchParams(url.searchParams)
    )

    // The URL carries the visitor's token, so only their browser reuses it.
    return Response.json(result, {
      headers: { 'Cache-Control': 'private, max-age=3600' }
    })
  } catch (error) {
    if (error instanceof GeocodeError) return errorResponse(error)

    // Never log the coordinates: the error alone is enough to debug.
    logServerError(error, { event: 'Location preview failed' })
    return errorResponse(
      new GeocodeError(
        'lookup_failed',
        'Could not look up this location. Try again shortly.',
        500
      )
    )
  }
}
