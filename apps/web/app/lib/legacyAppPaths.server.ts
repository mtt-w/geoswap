// The signed-in pages that moved under /app. Bookmarks and links in emails
// already sent still use the old paths. /convert and /bulk are public pages.
const legacyAppPaths = new Set(['/history', '/account', '/preferences'])

// A permanent redirect to the page's /app path, keeping the query. Browsers
// carry the fragment over themselves, so /account#delete-token=… still works.
export function legacyAppRedirect(url: URL): Response | null {
  if (!legacyAppPaths.has(url.pathname)) return null

  return new Response(null, {
    status: 301,
    headers: { Location: `/app${url.pathname}${url.search}` }
  })
}
