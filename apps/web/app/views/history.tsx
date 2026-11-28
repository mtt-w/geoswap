import { AppShell, ComingSoonBadge } from '@/components/app'
import { HistoryPreview } from '@/components/history'
import { requireAppUser } from '@/lib/appUser.server'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/history'

export const meta: MetaFunction = () => [{ title: 'History — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  return { user: await requireAppUser(request, context.cloudflare.env) }
}

export default function History({ loaderData }: Route.ComponentProps) {
  return (
    <AppShell
      badge={<ComingSoonBadge size='md' />}
      description='Coordinate lookups saved from the web app and browser extension will appear here, synced across your devices.'
      title='History'
      user={loaderData.user}
    >
      <HistoryPreview />
    </AppShell>
  )
}
