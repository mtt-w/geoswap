export const authFeatureFlagKey = 'web-auth'
export const authPreviewHostnameSuffix = '-geoswap-web.mttwllms.workers.dev'

export type AuthEnvironment = 'local' | 'preview' | 'production'

export function getAuthEnvironment(request: Request): AuthEnvironment {
  const hostname = new URL(request.url).hostname

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'local'
  }

  if (hostname.endsWith(authPreviewHostnameSuffix)) {
    return 'preview'
  }

  return 'production'
}

export const locationPreviewFeatureFlagKey = 'web-location-preview'

// Every flag fails closed: no binding or a failed read means off.
async function isFlagEnabled(env: Env, request: Request, key: string) {
  if (!env.FLAGS) return false

  try {
    return await env.FLAGS.getBooleanValue(key, false, {
      environment: getAuthEnvironment(request)
    })
  } catch {
    return false
  }
}

export const isAuthEnabled = (env: Env, request: Request) =>
  isFlagEnabled(env, request, authFeatureFlagKey)

// The homepage location preview, per environment: the off switch if
// anonymous lookups are abused.
export const isLocationPreviewEnabled = (env: Env, request: Request) =>
  isFlagEnabled(env, request, locationPreviewFeatureFlagKey)
