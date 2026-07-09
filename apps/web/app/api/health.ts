import { createDb } from '@/lib/db.server'
import { sql } from 'drizzle-orm'

import type { Route } from './+types/health'

export async function loader({ request, context }: Route.LoaderArgs) {
  const base = {
    ok: true,
    runtime: 'cloudflare-workers',
    hasCloudflareContext: Boolean(context.cloudflare)
  }

  if (new URL(request.url).searchParams.get('db') !== '1') {
    return Response.json(base)
  }

  try {
    await createDb(context.cloudflare.env).execute(sql`select 1`)
    return Response.json({ ...base, db: 'ok' })
  } catch (error) {
    return Response.json(
      {
        ...base,
        ok: false,
        db: error instanceof Error ? error.message : 'unreachable'
      },
      { status: 503 }
    )
  }
}
