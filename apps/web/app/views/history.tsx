import { AppShell, ComingSoonBadge } from '@/components/app'
import { HistoryList, HistoryRail } from '@/components/history'
import { requireAppUser } from '@/lib/appUser.server'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/history'

export const meta: MetaFunction = () => [{ title: 'History — GeoSwap' }]

const description =
  'Coordinate lookups saved from the web app and browser extension will appear here, synced across your devices.'

export async function loader({ request, context }: Route.LoaderArgs) {
  return { user: await requireAppUser(request, context.cloudflare.env) }
}

export default function History({ loaderData }: Route.ComponentProps) {
  return (
    <AppShell
      badge={<ComingSoonBadge size='sm' />}
      description={description}
      fill
      rail={<HistoryRail description={description} />}
      title='History'
      user={loaderData.user}
    >
      <HistoryList />
    </AppShell>
  )
}
