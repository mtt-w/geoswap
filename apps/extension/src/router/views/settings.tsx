import { PageHeader } from '@/components/layout'
import useIsProAccount from '@/hooks/useIsProAccount'
import { useStorage } from '@/hooks/useStorage'
import {
  defaultUserSettings,
  normalizeUserSettings,
  type UserSettings
} from '@/utils/settings'
import { storeUserSettings } from '@/utils/storage'
import { Stack, Switch, Text } from '@chakra-ui/react'
import {
  isDefaultPreferences,
  PreferencesFields,
  ResetPreferencesButton,
  SettingRow,
  SettingsSection
} from '@geoswap/ui/settings'

type DevSwitch = {
  key: 'enableProMode' | 'showDebugTools'
  title: string
  description: string
}

const devSwitches: DevSwitch[] = [
  {
    key: 'enableProMode',
    title: 'Pro mode',
    description: 'Shows Pro-gated UI while developing.'
  },
  {
    key: 'showDebugTools',
    title: 'Debug tools',
    description: 'Shows the debug drawer in development builds.'
  }
]

// The coordinate preferences, the same as the web app's, saved to browser
// sync storage. Development builds add their own switches.
export const Settings = () => {
  const { value: storedSettings, setValue: setStoredSettings } =
    useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)
  const isPro = useIsProAccount()
  const save = (next: Partial<UserSettings>) =>
    setStoredSettings(normalizeUserSettings({ ...settings, ...next }))

  return (
    <>
      <PageHeader
        actions={
          <ResetPreferencesButton
            disabled={isDefaultPreferences(settings)}
            // Keeps the development switches as they are.
            onReset={() =>
              save({
                ...defaultUserSettings,
                enableProMode: settings.enableProMode,
                showDebugTools: settings.showDebugTools
              })
            }
          />
        }
        backToConvert
        title='Settings'
      />
      <Stack
        flex={1}
        gap={6}
        overflowY='auto'
        paddingTop={5}
        paddingBottom={8}
        paddingX={6}
      >
        <Text color='fg.muted' fontSize='sm'>
          How GeoSwap shows your coordinates. Changes save automatically and
          sync through your browser.
        </Text>
        <PreferencesFields
          canUseProjections={isPro}
          preferences={settings}
          save={save}
        />
        {import.meta.env.DEV && (
          <SettingsSection label='Development'>
            {devSwitches.map((devSwitch) => (
              <Switch.Root
                key={devSwitch.key}
                checked={settings[devSwitch.key]}
                colorPalette='blue'
                onCheckedChange={(details) =>
                  save({ [devSwitch.key]: details.checked === true })
                }
                size='sm'
                asChild
              >
                <SettingRow
                  as='label'
                  description={devSwitch.description}
                  title={devSwitch.title}
                  cursor='pointer'
                >
                  <Switch.HiddenInput aria-label={devSwitch.title} />
                  <Switch.Control />
                </SettingRow>
              </Switch.Root>
            ))}
          </SettingsSection>
        )}
      </Stack>
    </>
  )
}
