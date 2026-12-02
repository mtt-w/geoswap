import {
  getPreferredExtensionStore,
  type ExtensionStore
} from '@/components/landing/extensionStore'
import { createContext, href, redirect } from 'react-router'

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

// The signed-in user: a serializable summary for the app shell, and the
// account id for the user's own records, which stays on the server.
export interface AppSession {
  user: AppUser
  userId: string
}

// Set by the app layout's middleware for every page under it.
export const appSessionContext = createContext<AppSession>()

// Guard for signed-in app pages: hidden (404) while the web-auth flag is off,
// and anonymous visitors go to /login.
export async function requireAppSession(
  request: Request,
  env: Env
): Promise<AppSession> {
  if (!(await isAuthEnabled(env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  const session = await getSession(request, env)

  if (!session) {
    throw redirect(href('/login'))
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
