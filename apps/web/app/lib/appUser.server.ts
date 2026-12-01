import {
  getPreferredExtensionStore,
  type ExtensionStore
} from '@/components/landing/extensionStore'
import { redirect } from 'react-router'

import { normalizeTier, type Tier } from './entitlements.server'
import { isAuthEnabled } from './featureFlags.server'
import { getSession } from './session.server'
import { parseSidebarCookie, type SidebarState } from './sidebarPreference'

export interface AppUser {
  email: string
  name: string
  tier: Tier
  // Shell preference read from a cookie so SSR renders the right sidebar.
  sidebar: SidebarState
  // The extension store for this browser, for the sidebar's install link.
  extensionStore: ExtensionStore
}

// Guard for signed-in app pages: hidden (404) while the web-auth flag is off,
// anonymous visitors go to /login, and signed-in users get a serializable
// summary for the app shell.
export async function requireAppUser(
  request: Request,
  env: Env
): Promise<AppUser> {
  return (await requireAppSession(request, env)).user
}

// The same guard for pages that also read or write the user's own records:
// adds the account id, which stays on the server.
export async function requireAppSession(
  request: Request,
  env: Env
): Promise<{ user: AppUser; userId: string }> {
  if (!(await isAuthEnabled(env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  const session = await getSession(request, env)

  if (!session) {
    throw redirect('/login')
  }

  return {
    user: {
      email: session.user.email,
      name: session.user.name,
      tier: normalizeTier(session.user.tier),
      sidebar: parseSidebarCookie(request.headers.get('Cookie')),
      extensionStore: getPreferredExtensionStore(
        request.headers.get('user-agent')
      )
    },
    userId: session.user.id
  }
}
