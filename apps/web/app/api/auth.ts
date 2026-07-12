import { createAuth } from '@/lib/auth.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'

import type { Route } from './+types/auth'

async function handleAuthRequest(request: Request, env: Env) {
  const url = new URL(request.url)
  const isProductionOAuthCallback =
    url.origin === 'https://geoswap.io' &&
    url.pathname === '/api/auth/callback/google'

  if (!(await isAuthEnabled(env, request)) && !isProductionOAuthCallback) {
    return new Response(null, { status: 404 })
  }

  return createAuth(env).handler(request)
}

export function loader({ request, context }: Route.LoaderArgs) {
  return handleAuthRequest(request, context.cloudflare.env)
}

export function action({ request, context }: Route.ActionArgs) {
  return handleAuthRequest(request, context.cloudflare.env)
}
