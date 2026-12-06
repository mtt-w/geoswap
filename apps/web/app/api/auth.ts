import { createAuth } from '@/lib/auth.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { logServerError } from '@/lib/logError.server'

import type { Route } from './+types/auth'

async function handleAuthRequest(
  request: Request,
  url: URL,
  { env, ctx }: { env: Env; ctx: ExecutionContext }
) {
  const isProductionOAuthCallback =
    url.origin === 'https://geoswap.io' &&
    url.pathname === '/api/auth/callback/google'

  if (!(await isAuthEnabled(env, request)) && !isProductionOAuthCallback) {
    return new Response(null, { status: 404 })
  }

  const auth = createAuth(env, ctx)

  // better-auth answers its own errors, but some run before its error
  // handler, such as the database rate limiter. Log those redacted and answer
  // with a plain 500. Its 4xx responses are returned, not thrown, and pass
  // through unchanged, as does a Response thrown on purpose.
  try {
    return await auth.handler(request)
  } catch (error) {
    if (error instanceof Response) {
      return error
    }

    logServerError(error, { event: 'Auth request failed' })
    return new Response(null, { status: 500 })
  }
}

export function loader({ request, url, context }: Route.LoaderArgs) {
  return handleAuthRequest(request, url, context.get(cloudflareContext))
}

export function action({ request, url, context }: Route.ActionArgs) {
  return handleAuthRequest(request, url, context.get(cloudflareContext))
}
