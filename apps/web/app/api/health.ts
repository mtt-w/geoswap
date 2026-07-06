import type { Route } from './+types/health'

export function loader({ context }: Route.LoaderArgs) {
  return Response.json({
    ok: true,
    runtime: 'cloudflare-workers',
    hasCloudflareContext: Boolean(context.cloudflare)
  })
}
