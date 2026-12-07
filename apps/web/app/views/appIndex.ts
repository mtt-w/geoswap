import { appEntryPath } from '@/lib/appEntry'
import { redirect } from 'react-router'

// /app on its own opens Convert. It sits under the app layout, so its guard
// sends an anonymous visitor to login first.
export function loader() {
  return redirect(appEntryPath)
}
