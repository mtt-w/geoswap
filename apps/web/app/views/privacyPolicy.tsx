import { DocumentPage } from '@/components/document'
import { getPreferredExtensionStore } from '@/components/landing'
import { LegalDocument, privacyPolicy } from '@/components/legal'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'

import type { Route } from './+types/privacyPolicy'

export const meta: Route.MetaFunction = () => [
  { title: privacyPolicy.metaTitle },
  { name: 'description', content: privacyPolicy.description }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    authEnabled: await isAuthEnabled(
      context.get(cloudflareContext).env,
      request
    ),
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
