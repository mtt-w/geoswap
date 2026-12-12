import { createRequestHandler } from 'react-router'

import { createCloudflareContext } from '../app/lib/cloudflare.server'
import { legacyAppRedirect } from '../app/lib/legacyAppPaths.server'

declare global {
  interface Env {}

  interface CloudflareEnvironment extends Env {}
}

const requestHandler = createRequestHandler(
  () => import('virtual:react-router/server-build'),
  import.meta.env.MODE
)

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    const redirect = legacyAppRedirect(url)
    if (redirect) return redirect

    return requestHandler(request, createCloudflareContext(env, ctx))
  }
} satisfies ExportedHandler<CloudflareEnvironment>
