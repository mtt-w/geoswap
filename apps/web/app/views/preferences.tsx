import { SettingsLayout } from '@/components/app'
import {
  PreferencesResetButton,
  PreferencesSection,
  type PreferencesActionData
} from '@/components/preferences'
import { appSessionContext } from '@/lib/appUser.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { hasTier } from '@/lib/entitlements.server'
import { logServerError } from '@/lib/logError.server'
import {
  getCoordinatePreferences,
  setCoordinatePreferences
} from '@/lib/preferences.server'
import { data } from 'react-router'

import type { Route } from './+types/preferences'

export const meta: Route.MetaFunction = () => [
  { title: 'Preferences | GeoSwap' }
]

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)
  const { user, userId } = context.get(appSessionContext)

  return {
    user,
    // Projections are Pro. Saving keeps them either way, so a plan change
    // doesn't lose them.
    canUseProjections: hasTier(user.tier, 'pro'),
    preferences: await getCoordinatePreferences(env, userId)
  }
}

// Saves the preferences. The body is untrusted JSON; saving keeps only known
// preferences, with numbers clamped to their ranges.
export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext)
  const { userId } = context.get(appSessionContext)
  const invalid = data<PreferencesActionData>(
    { error: 'Those preferences could not be read. Reload and try again.' },
    { status: 400 }
  )

  if (!request.headers.get('Content-Type')?.includes('application/json')) {
    return invalid
  }

  let input: unknown

  try {
    input = await request.json()
  } catch {
    return invalid
  }

  try {
    await setCoordinatePreferences(env, userId, input)
  } catch (error) {
    logServerError(error, { event: 'Saving preferences failed', userId })

    return data<PreferencesActionData>(
      { error: 'Your preferences could not be saved. Try again.' },
      { status: 503 }
    )
  }

  return data<PreferencesActionData>({ ok: true })
}

export default function Preferences({ loaderData }: Route.ComponentProps) {
  const { canUseProjections, user, preferences } = loaderData

  return (
    <SettingsLayout
      actions={<PreferencesResetButton preferences={preferences} />}
      description='How Convert shows your coordinates. Bulk conversion starts from your precision. Changes save automatically.'
      title='Preferences'
      user={user}
    >
      <PreferencesSection
        canUseProjections={canUseProjections}
        preferences={preferences}
      />
    </SettingsLayout>
  )
}
