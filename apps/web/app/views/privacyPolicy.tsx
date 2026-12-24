import { DocumentPage } from '@/components/document'
import { getPreferredExtensionStore } from '@/components/landing'
import { LegalDocument, privacyPolicy } from '@/components/legal'
import { socialMeta } from '@/lib/socialMeta'

import type { Route } from './+types/privacyPolicy'

export const meta: Route.MetaFunction = () => [
  { title: privacyPolicy.metaTitle },
  { name: 'description', content: privacyPolicy.description },
  ...socialMeta(privacyPolicy.metaTitle, privacyPolicy.description)
]

export async function loader({ request }: Route.LoaderArgs) {
  return {
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function PrivacyPolicy({ loaderData }: Route.ComponentProps) {
  return (
    <DocumentPage {...loaderData}>
      <LegalDocument document={privacyPolicy} />
    </DocumentPage>
  )
}
