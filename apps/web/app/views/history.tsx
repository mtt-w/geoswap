import { AppShell, ComingSoonBadge } from '@/components/app'
import { HistoryList, HistoryRail } from '@/components/history'
import { appSessionContext } from '@/lib/appUser.server'

import type { Route } from './+types/history'

export const meta: Route.MetaFunction = () => [{ title: 'History — GeoSwap' }]

const description =
  'Coordinate lookups saved from the web app and browser extension will appear here, synced across your devices.'

export function loader({ context }: Route.LoaderArgs) {
  return { user: context.get(appSessionContext).user }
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
