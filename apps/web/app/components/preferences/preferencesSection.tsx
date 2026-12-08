import { Text } from '@chakra-ui/react'
import {
  defaultCoordinatePreferences,
  normalizeCoordinatePreferences,
  type CoordinatePreferences,
  type CoordinatePreferencesInput
} from '@geoswap/core'
import {
  isDefaultPreferences,
  PreferencesFields,
  ResetPreferencesButton
} from '@geoswap/ui/settings'
import { href, useFetcher } from 'react-router'

// What the preferences route's action answers a save with.
export type PreferencesActionData = { ok: true } | { error: string }

// The saved preferences, or the ones being saved. Every user of the shared
// fetcher key sees the same pending save, so the header's reset and the
// sections always agree.
const usePreferences = (saved: CoordinatePreferences) => {
  const fetcher = useFetcher<PreferencesActionData>({ key: 'preferences' })
  const preferences = fetcher.json
    ? normalizeCoordinatePreferences(fetcher.json as CoordinatePreferencesInput)
    : saved
  const save = (next: Partial<CoordinatePreferences>) =>
    fetcher.submit(
      { ...preferences, ...next },
      {
        method: 'post',
        action: href('/app/preferences'),
        encType: 'application/json'
      }
    )
  const saveError =
    fetcher.state === 'idle' && fetcher.data && 'error' in fetcher.data
      ? fetcher.data.error
      : null

  return { preferences, save, saveError }
}

// Reset to defaults, for the page's header bar.
export const PreferencesResetButton = ({
  preferences: saved
}: {
  preferences: CoordinatePreferences
}) => {
  const { preferences, save } = usePreferences(saved)

  return (
    <ResetPreferencesButton
      disabled={isDefaultPreferences(preferences)}
      onReset={() => save(defaultCoordinatePreferences)}
    />
  )
}

// The coordinate preferences, the same settings as the extension's. Each
// change saves at once and shows before the save finishes.
export const PreferencesSection = ({
  canUseProjections,
  preferences: saved
}: {
  canUseProjections: boolean
  preferences: CoordinatePreferences
}) => {
  const { preferences, save, saveError } = usePreferences(saved)

  return (
    <>
      {saveError ? (
        <Text color='red.fg' fontSize='sm' role='alert'>
          {saveError}
        </Text>
      ) : null}
      <PreferencesFields
        canUseProjections={canUseProjections}
        // City lookups are Pro, like projections.
        locationDetail={{ pro: canUseProjections }}
        preferences={preferences}
        save={save}
      />
    </>
  )
}
