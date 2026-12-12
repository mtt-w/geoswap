import {
  defaultCoordinatePreferences,
  normalizeCoordinatePreferences,
  type CoordinatePreferences,
  type CoordinatePreferencesInput
} from '@geoswap/ui/preferences'
import type { AxisOrder } from 'geoswap'

// The coordinate preferences are shared with the web app through
// @geoswap/ui/preferences; the extension adds its development-only switches.
export { basicPrecisionPresets, type BasicPrecisionLevel } from 'geoswap'
export {
  advancedPrecisionOptions,
  createOutputFormatSettings,
  defaultOutputFormats,
  getEffectivePrecision,
  outputFormatOptions,
  type AdvancedPrecisionSettings,
  type OutputFormatKey,
  type OutputFormatSettings,
  type PrecisionMode
} from '@geoswap/ui/preferences'

export type CoordinateOrderPreference = AxisOrder

export interface UserSettings extends CoordinatePreferences {
  showDebugTools: boolean
}

type UserSettingsInput = CoordinatePreferencesInput &
  Partial<Pick<UserSettings, 'showDebugTools'>>

export const defaultUserSettings: UserSettings = {
  ...defaultCoordinatePreferences,
  showDebugTools: true
}

export const normalizeUserSettings = (
  settings?: UserSettingsInput | null
): UserSettings => ({
  ...normalizeCoordinatePreferences(settings),
  showDebugTools:
    typeof settings?.showDebugTools === 'boolean'
      ? settings.showDebugTools
      : defaultUserSettings.showDebugTools
})
