import { useEffect, useState } from 'react'
import {
  ChangeEmailDialog,
  ChangePasswordDialog,
  ConnectGoogleButton,
  DeleteAccountDialog,
  DisconnectGoogleDialog,
  DownloadDataButton,
  EditNameDialog
} from '@/components/account'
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
import { getSignInProviders } from '@/lib/accountData.server'
import { accountRedirectErrorMessage } from '@/lib/accountErrors'
import { appSessionContext } from '@/lib/appUser.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { deleteTokenFromHash, holdsDeleteToken } from '@/lib/deleteLink'
import {
  Alert,
  Avatar,
  Button,
  CloseButton,
  HStack,
  Icon
} from '@chakra-ui/react'
import { FaGoogle } from 'react-icons/fa'
import { LuKeyRound, LuLogOut } from 'react-icons/lu'
import { href, Link, useSearchParams } from 'react-router'

import type { Route } from './+types/account'

export const meta: Route.MetaFunction = () => [
  { title: 'Your account | GeoSwap' }
]

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)
  const { user, userId } = context.get(appSessionContext)
  const providers = new Set(await getSignInProviders(env, userId))

  return {
    user,
    // How the user signs in: 'credential' is email and password.
    hasPassword: providers.has('credential'),
    hasGoogle: providers.has('google'),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

// The emailed deletion link carries its token in the fragment
// (#delete-token=…), which never reaches the server, so the browser reads it
// here. It stays in the address bar until the deletion has an outcome, so a
// refresh still has it.
const useDeleteToken = () => {
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const read = () => setToken(deleteTokenFromHash(window.location.hash))

    read()
    // The link can also open in a tab already on this page.
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  // Drops a spent link from the address bar and history, and, unless only
  // the address should change, from the page. Only that link: a newer one
  // opened meanwhile stays.
  const forget = (spent: string, { keepShown = false } = {}) => {
    if (holdsDeleteToken(window.location.hash, spent)) {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search
      )
    }
    if (!keepShown) {
      setToken((current) => (current === spent ? null : current))
    }
  }

  return [token, forget] as const
}

const extensionStoreOrder = (preferred: ExtensionStore): ExtensionStore[] =>
  preferred === 'firefox' ? ['firefox', 'chrome'] : ['chrome', 'firefox']

export default function Account({ loaderData }: Route.ComponentProps) {
  const { user, hasPassword, hasGoogle, preferredStore } = loaderData
  const { isSigningOut, signOut } = useSignOut()
  const [searchParams, setSearchParams] = useSearchParams()
  const [deleteToken, forgetDeleteToken] = useDeleteToken()
  const redirectError = searchParams.get('error')
  const isFree = user.tier === 'free'

  return (
    <SettingsLayout
      actions={
        <Button
          loading={isSigningOut}
          onClick={signOut}
          size='xs'
          variant='outline'
        >
          <LuLogOut />
          Sign out
        </Button>
      }
      description='Your GeoSwap profile, sign-in, plan, and data.'
      title='Account'
      user={user}
    >
      {redirectError ? (
        // One line with no title: centred, and the close button no taller
        // than the text, so it adds no space below it.
        <Alert.Root
          alignItems='center'
          role='alert'
          status='error'
          variant='subtle'
        >
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>
              {accountRedirectErrorMessage(redirectError)}
            </Alert.Description>
          </Alert.Content>
          <CloseButton
            marginEnd={-1}
            aria-label='Dismiss'
            marginY={-0.5}
            onClick={() => setSearchParams({}, { replace: true })}
            size='2xs'
          />
        </Alert.Root>
      ) : null}

      <SettingsSection label='Profile'>
        <SettingRow
          description={user.name}
          leading={
            <Avatar.Root colorPalette='blue' size='sm' variant='subtle'>
              <Avatar.Fallback name={user.name} />
            </Avatar.Root>
          }
          title='Name'
        >
          <EditNameDialog name={user.name} />
        </SettingRow>
        <SettingRow description={user.email} title='Email'>
          <ChangeEmailDialog email={user.email} />
        </SettingRow>
      </SettingsSection>

      <SettingsSection label='Sign-in'>
        <SettingRow
          description={
            hasPassword
              ? 'Sign in with your email and password.'
              : 'Add a password to sign in with your email.'
          }
          leading={
            <Icon boxSize={4} color='fg.muted'>
              <LuKeyRound />
            </Icon>
          }
          title='Password'
        >
          {hasPassword ? (
            <ChangePasswordDialog />
          ) : (
            <Button asChild size='xs' variant='outline'>
              <Link to={href('/forgot-password')}>Set password</Link>
            </Button>
          )}
        </SettingRow>
        <SettingRow
          description={
            !hasGoogle
              ? 'Sign in with your Google account.'
              : hasPassword
                ? 'Connected.'
                : 'Connected. Add a password before you disconnect it.'
          }
          leading={
            <Icon boxSize={4} color='fg.muted'>
              <FaGoogle />
            </Icon>
          }
          title='Google'
        >
          {!hasGoogle ? (
            <ConnectGoogleButton />
          ) : hasPassword ? (
            <DisconnectGoogleDialog />
          ) : null}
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

      <SettingsSection label='Your data'>
        <SettingRow
          description='Get a copy of your account data.'
          title='Download your data'
        >
          <DownloadDataButton />
        </SettingRow>
        <SettingRow
          description='Permanently delete your account and everything in it.'
          title='Delete account'
        >
          <DeleteAccountDialog
            confirmToken={deleteToken}
            email={user.email}
            hasPassword={hasPassword}
            onForgetToken={forgetDeleteToken}
          />
        </SettingRow>
      </SettingsSection>
    </SettingsLayout>
  )
}
