import { SettingsLayout } from '@/components/app'
import {
  PreferencesResetButton,
  PreferencesSection,
  type PreferencesActionData
} from '@/components/preferences'
import { requireAppSession } from '@/lib/appUser.server'
import {
  getCoordinatePreferences,
  setCoordinatePreferences
} from '@/lib/preferences.server'
import { data, type MetaFunction } from 'react-router'

import type { Route } from './+types/preferences'

export const meta: MetaFunction = () => [{ title: 'Preferences — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.cloudflare
  const { user, userId } = await requireAppSession(request, env)

  return { user, preferences: await getCoordinatePreferences(env, userId) }
}

// Saves the preferences. The body is untrusted JSON; saving keeps only known
// preferences, with numbers clamped to their ranges.
export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.cloudflare
  const { userId } = await requireAppSession(request, env)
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
    console.error('Saving preferences failed', error)

    return data<PreferencesActionData>(
      { error: 'Your preferences could not be saved. Try again.' },
      { status: 503 }
    )
  }

  return data<PreferencesActionData>({ ok: true })
}

export default function Preferences({ loaderData }: Route.ComponentProps) {
  const { user, preferences } = loaderData

  return (
    <SettingsLayout
      actions={<PreferencesResetButton preferences={preferences} />}
      description='How Convert shows your coordinates. Bulk conversion starts from your precision. Changes save automatically.'
      title='Preferences'
      user={user}
    >
      <PreferencesSection preferences={preferences} />
    </SettingsLayout>
  )
}
