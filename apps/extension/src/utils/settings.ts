import {
  defaultCoordinatePreferences,
  normalizeCoordinatePreferences,
  type AxisOrder,
  type CoordinatePreferences,
  type CoordinatePreferencesInput
} from '@geoswap/core'

// The coordinate preferences are shared with the web app through
// @geoswap/core; the extension adds its development-only switches.
export {
  advancedPrecisionOptions,
  basicPrecisionPresets,
  createOutputFormatSettings,
  defaultOutputFormats,
  getEffectivePrecision,
  outputFormatOptions
} from '@geoswap/core'
export type {
  AdvancedPrecisionSettings,
  BasicPrecisionLevel,
  OutputFormatKey,
  OutputFormatSettings,
  PrecisionMode
} from '@geoswap/core'

export type CoordinateOrderPreference = AxisOrder

export interface UserSettings extends CoordinatePreferences {
  showDebugTools: boolean
  enableProMode: boolean
}

type UserSettingsInput = CoordinatePreferencesInput &
  Partial<Pick<UserSettings, 'showDebugTools' | 'enableProMode'>>

export const defaultUserSettings: UserSettings = {
  ...defaultCoordinatePreferences,
  showDebugTools: true,
  enableProMode: true
}

export const normalizeUserSettings = (
  settings?: UserSettingsInput | null
): UserSettings => ({
  ...normalizeCoordinatePreferences(settings),
  showDebugTools:
    typeof settings?.showDebugTools === 'boolean'
      ? settings.showDebugTools
      : defaultUserSettings.showDebugTools,
  enableProMode:
    typeof settings?.enableProMode === 'boolean'
      ? settings.enableProMode
      : defaultUserSettings.enableProMode
})
