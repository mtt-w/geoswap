type RedirectTarget = {
  location: string
  preserveSearch: boolean
}

// The retired /app/* paths now redirect permanently to the public pages.
const legacyAppRedirects = new Map<string, RedirectTarget>([
  ['/app', { location: '/convert', preserveSearch: true }],
  ['/app/', { location: '/convert', preserveSearch: true }],
  ['/app/convert', { location: '/convert', preserveSearch: true }],
  ['/app/bulk', { location: '/bulk', preserveSearch: true }],
  ['/app/preferences', { location: '/convert', preserveSearch: false }],
  ['/app/account', { location: '/', preserveSearch: false }],
  ['/app/history', { location: '/', preserveSearch: false }]
])

export function legacyAppRedirect(url: URL): Response | null {
  const target = legacyAppRedirects.get(url.pathname)
  if (!target) return null

  const search = target.preserveSearch ? url.search : ''
  return new Response(null, {
    status: 301,
    headers: { Location: `${target.location}${search}` }
  })
}
