import { ChangelogDocument, changelogMeta } from '@/components/changelog'
import { DocumentPage } from '@/components/document'
import { getPreferredExtensionStore } from '@/components/landing'

import type { Route } from './+types/changelog'

export const meta: Route.MetaFunction = () => [
  { title: changelogMeta.title },
  { name: 'description', content: changelogMeta.description }
]

export async function loader({ request }: Route.LoaderArgs) {
  return {
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function Changelog({ loaderData }: Route.ComponentProps) {
  return (
    <DocumentPage {...loaderData}>
      <ChangelogDocument />
    </DocumentPage>
  )
}
