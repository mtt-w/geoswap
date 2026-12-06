import { createAuth } from '@/lib/auth.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'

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

  return createAuth(env, ctx).handler(request)
}

export function loader({ request, url, context }: Route.LoaderArgs) {
  return handleAuthRequest(request, url, context.get(cloudflareContext))
}

export function action({ request, url, context }: Route.ActionArgs) {
  return handleAuthRequest(request, url, context.get(cloudflareContext))
}
