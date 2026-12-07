import { createRequestHandler } from 'react-router'

import { createCloudflareContext } from '../app/lib/cloudflare.server'
import { corsPreflightResponse } from '../app/lib/cors.server'
import { legacyAppRedirect } from '../app/lib/legacyAppPaths.server'

declare global {
  interface Env {
    FLAGS?: Flagship
    HYPERDRIVE: Hyperdrive
    BETTER_AUTH_SECRET: string
    BETTER_AUTH_URL: string
    OAUTH_PROXY_SECRET: string
    STRIPE_SECRET_KEY: string
    STRIPE_WEBHOOK_SECRET: string
    STRIPE_PRICE_PRO_MONTHLY: string
    STRIPE_PRICE_PRO_ANNUAL: string
    GOOGLE_CLIENT_ID: string
    GOOGLE_CLIENT_SECRET: string
    // Optional: without it, location lookups answer 503.
    BIGDATACLOUD_API_KEY?: string
    // Per-IP limit for the homepage location preview (wrangler ratelimits).
    GEOCODE_PREVIEW_LIMITER?: RateLimit
    // Email Sending (wrangler send_email) for verification and password reset.
    EMAIL: SendEmail
  }

  interface CloudflareEnvironment extends Env {}
}

// Bearer-token API routes the extension may call cross-origin.
const corsPaths = new Set(['/api/convert/bulk', '/api/reverse-geocode'])

const requestHandler = createRequestHandler(
  () => import('virtual:react-router/server-build'),
  import.meta.env.MODE
)

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS' && corsPaths.has(url.pathname)) {
      return corsPreflightResponse()
    }

    const redirect = legacyAppRedirect(url)
    if (redirect) return redirect

    return requestHandler(request, createCloudflareContext(env, ctx))
  }
} satisfies ExportedHandler<CloudflareEnvironment>
