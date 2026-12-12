import { redirect } from 'react-router'

import type { Route } from './+types/appBulkRedirect'

// Bulk conversion is public now; redirect bookmarks from /app/bulk while
// keeping a loader under appLayout.
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  return redirect(`/bulk${url.search}`, 301)
}
