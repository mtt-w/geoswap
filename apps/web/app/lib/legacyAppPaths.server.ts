// The signed-in pages that moved under /app. Bookmarks and links in emails
// already sent still use the old paths. /convert isn't here: it's the public
// converter now.
const legacyAppPaths = new Set([
  '/bulk',
  '/history',
  '/account',
  '/preferences'
])

// A permanent redirect to the page's /app path, keeping the query. Browsers
// carry the fragment over themselves, so /account#delete-token=… still works.
export function legacyAppRedirect(url: URL): Response | null {
  if (!legacyAppPaths.has(url.pathname)) return null

  return new Response(null, {
    status: 301,
    headers: { Location: `/app${url.pathname}${url.search}` }
  })
}
