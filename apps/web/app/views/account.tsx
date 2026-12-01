import {
  ComingSoonBadge,
  PlanBadge,
  SettingRow,
  SettingsLayout,
  SettingsSection,
  useSignOut
} from '@/components/app'
import {
  ExtensionInstallButton,
  getPreferredExtensionStore,
  type ExtensionStore
} from '@/components/landing'
import { requireAppUser } from '@/lib/appUser.server'
import { Avatar, Button, HStack } from '@chakra-ui/react'
import { LuLogOut } from 'react-icons/lu'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/account'

export const meta: MetaFunction = () => [{ title: 'Your account — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    user: await requireAppUser(request, context.cloudflare.env),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

const extensionStoreOrder = (preferred: ExtensionStore): ExtensionStore[] =>
  preferred === 'firefox' ? ['firefox', 'chrome'] : ['chrome', 'firefox']

export default function Account({ loaderData }: Route.ComponentProps) {
  const { user, preferredStore } = loaderData
  const { isSigningOut, signOut } = useSignOut()
  const isFree = user.tier === 'free'

  return (
    <SettingsLayout
      description='Your GeoSwap profile, plan, and browser extension.'
      title='Account'
      user={user}
    >
      <SettingsSection label='Profile'>
        <SettingRow
          description={user.email}
          leading={
            <Avatar.Root colorPalette='blue' size='sm' variant='subtle'>
              <Avatar.Fallback name={user.name} />
            </Avatar.Root>
          }
          title={user.name}
          wide
        >
          <Button
            loading={isSigningOut}
            onClick={signOut}
            size='xs'
            variant='outline'
          >
            <LuLogOut />
            Sign out
          </Button>
        </SettingRow>
      </SettingsSection>

      <SettingsSection label='Plan and billing'>
        <SettingRow
          description={
            isFree
              ? 'You’re on the Free plan. Pro subscriptions aren’t available yet.'
              : 'Your Pro beta access is active.'
          }
          title={
            <HStack gap={2}>
              Plan
              <PlanBadge size='xs' tier={user.tier} />
            </HStack>
          }
        />
        <SettingRow title='Billing and invoices'>
          <ComingSoonBadge size='xs' />
        </SettingRow>
      </SettingsSection>

      <SettingsSection label='Browser extension'>
        <SettingRow
          description='Convert coordinates from your browser’s toolbar.'
          title='GeoSwap extension'
          wide
        >
          {/* Both stores, this browser's first. */}
          <HStack flexWrap='wrap' gap={2}>
            {extensionStoreOrder(preferredStore).map((store) => (
              <ExtensionInstallButton
                key={store}
                size='xs'
                store={store}
                variant='outline'
              />
            ))}
          </HStack>
        </SettingRow>
        <SettingRow title='Sync settings and lookups with the extension'>
          <ComingSoonBadge size='xs' />
        </SettingRow>
      </SettingsSection>
    </SettingsLayout>
  )
}
