import { AuthConfigurationError, createAuth } from '@/lib/auth.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'

import type { Route } from './+types/auth'

const productionAuthOrigin = 'https://geoswap.io'
const googleOAuthCallbackPath = '/api/auth/callback/google'

function isProductionOAuthCallback(request: Request) {
  const url = new URL(request.url)
  return (
    url.origin === productionAuthOrigin &&
    url.pathname === googleOAuthCallbackPath
  )
}

async function handleAuthRequest(request: Request, env: Env) {
  const authEnabled = await isAuthEnabled(env, request)

  if (!authEnabled && !isProductionOAuthCallback(request)) {
    return new Response(null, { status: 404 })
  }

  try {
    return await createAuth(env).handler(request)
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return Response.json(
        { error: 'Authentication is not configured.' },
        { status: 503 }
      )
    }

    throw error
  }
}

export function loader({ request, context }: Route.LoaderArgs) {
  return handleAuthRequest(request, context.cloudflare.env)
}

export function action({ request, context }: Route.ActionArgs) {
  return handleAuthRequest(request, context.cloudflare.env)
}
