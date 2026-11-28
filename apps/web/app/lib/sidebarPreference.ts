// Remembers whether the signed-in app's sidebar is collapsed. Stored in a
// cookie so the server renders the right width with no flash on load.
export const sidebarCookieName = 'geoswap-sidebar'

export type SidebarState = 'expanded' | 'collapsed'

const oneYearInSeconds = 60 * 60 * 24 * 365

// Reads the preference from a Cookie header; anything unexpected is expanded.
export function parseSidebarCookie(cookieHeader: string | null): SidebarState {
  if (!cookieHeader) return 'expanded'

  for (const part of cookieHeader.split(';')) {
    const [name, ...value] = part.trim().split('=')

    if (name === sidebarCookieName) {
      return value.join('=') === 'collapsed' ? 'collapsed' : 'expanded'
    }
  }

  return 'expanded'
}

// The document.cookie string that stores a preference for a year.
export function serializeSidebarCookie(state: SidebarState): string {
  return `${sidebarCookieName}=${state}; Path=/; Max-Age=${oneYearInSeconds}; SameSite=Lax`
}
