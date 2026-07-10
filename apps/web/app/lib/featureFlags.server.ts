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

export async function isAuthEnabled(env: Env, request: Request) {
  if (!env.FLAGS) return false

  try {
    return await env.FLAGS.getBooleanValue(authFeatureFlagKey, false, {
      environment: getAuthEnvironment(request)
    })
  } catch {
    return false
  }
}
