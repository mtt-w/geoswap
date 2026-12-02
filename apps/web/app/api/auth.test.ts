import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it } from 'vitest'

import type { Route } from './+types/auth'
import { loader } from './auth'

const loaderArgs = (request: Request, env: Partial<Env>) =>
  ({
    request,
    url: new URL(request.url),
    context: createCloudflareContext(env as Env, {} as ExecutionContext)
  }) as unknown as Route.LoaderArgs

describe('auth API feature gate', () => {
  it('returns not found when the auth flag is unavailable', async () => {
    const response = await loader(
      loaderArgs(new Request('https://geoswap.io/api/auth/get-session'), {})
    )

    expect(response.status).toBe(404)
  })

  it('only checks auth configuration after the auth flag is enabled', async () => {
    const FLAGS = {
      getBooleanValue: async () => true
    } as unknown as Flagship

    await expect(
      loader(
        loaderArgs(
          new Request(
            'https://abc123-geoswap-web.mttwllms.workers.dev/api/auth/get-session'
          ),
          { FLAGS }
        )
      )
    ).rejects.toThrow(/Missing auth binding/)
  })

  it('keeps the production Google callback available to the OAuth proxy', async () => {
    await expect(
      loader(
        loaderArgs(
          new Request(
            'https://geoswap.io/api/auth/callback/google?code=test&state=test'
          ),
          {}
        )
      )
    ).rejects.toThrow(/Missing auth binding/)
  })
})
