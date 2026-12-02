import { appSessionContext, requireAppSession } from '@/lib/appUser.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { Outlet } from 'react-router'

import type { Route } from './+types/appLayout'

// Guards every signed-in app page once per request, before its loader or
// action runs. Server middleware only runs when the router asks the server
// for data, so each page under this layout needs a loader.
export const middleware: Route.MiddlewareFunction[] = [
  async ({ request, context }) => {
    const { env } = context.get(cloudflareContext)
    context.set(appSessionContext, await requireAppSession(request, env))
  }
]

export default function AppLayout() {
  return <Outlet />
}
