import { useMemo, useState, type ReactNode } from 'react'
import { PageWrapper } from '@/components/layout'
import { useStorage } from '@/hooks/useStorage'
import {
  advancedPrecisionOptions,
  createOutputFormatSettings,
  defaultUserSettings,
  normalizeUserSettings,
  outputFormatOptions,
  type AdvancedPrecisionSettings,
  type BasicPrecisionLevel,
  type OutputFormatKey,
  type UserSettings
} from '@/utils/settings'
import { storeUserSettings } from '@/utils/storage'
import {
  Box,
  Button,
  createListCollection,
  Flex,
  Group,
  Heading,
  Popover,
  Portal,
  SegmentGroup,
  Select,
  SimpleGrid,
  Slider,
  Stack,
  Switch,
  Text,
  useSlider
} from '@chakra-ui/react'

type SettingsSectionProps = {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}

const SettingsSection = ({
  title,
  description,
  action,
  children
}: SettingsSectionProps) => (
  <Stack
    gap={3}
    padding={4}
    background={'bg.subtle'}
    border={'1px solid'}
    borderColor={'bg.emphasized'}
    borderRadius={'xl'}
  >
    <Flex alignItems={'flex-start'} justifyContent={'space-between'} gap={3}>
      <Stack gap={0.5}>
        <Text fontWeight={'bold'}>{title}</Text>
        {description && (
          <Text textStyle={'sm'} color={'fg.muted'}>
            {description}
          </Text>
        )}
      </Stack>
      {action}
    </Flex>
    {children}
  </Stack>
)

const coordinateOrderOptions = createListCollection({
  items: [
    { value: 'yx', label: 'Y,X' },
    { value: 'xy', label: 'X,Y' }
  ]
})

const basicPrecisionOptions = createListCollection({
  items: [
    { value: 'low', label: 'Low (~100m)' },
    { value: 'medium', label: 'Medium (~1m)' },
    { value: 'high', label: 'High (~1cm)' }
  ]
})

type AdvancedPrecisionOption = (typeof advancedPrecisionOptions)[number]

type PrecisionSliderProps = {
  option: AdvancedPrecisionOption
  value: number
  onCommit: (key: keyof AdvancedPrecisionSettings, value: number) => void
}

const PrecisionSlider = ({ option, value, onCommit }: PrecisionSliderProps) => {
  const slider = useSlider({
    min: option.min,
    max: option.max,
    step: option.step,
    defaultValue: [value],
    onValueChangeEnd: (event) => {
      onCommit(option.key, event.value[0] ?? value)
    }
  })

  return (
    <Slider.RootProvider colorPalette='blue' value={slider}>
      <Flex alignItems={'center'} justifyContent={'space-between'} gap={3}>
        <Slider.Label>{option.label}</Slider.Label>
        <Group align='baseline'>
          <Text textStyle={'xs'} color={'fg.muted'}>
            {option.valueLabel}
          </Text>
          <Slider.ValueText fontFamily={'mono'} />
        </Group>
      </Flex>
      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumbs />
      </Slider.Control>
    </Slider.RootProvider>
  )
}

export const Settings = () => {
  const [isResetPopoverOpen, setIsResetPopoverOpen] = useState(false)
  const {
    value: storedSettings,
    setValue: setStoredSettings,
    isLoading
  } = useStorage(storeUserSettings)
  const settings = useMemo(
    () => normalizeUserSettings(storedSettings),
    [storedSettings]
  )

  const updateSettings = (nextSettings: Partial<UserSettings>) => {
    setStoredSettings(
      normalizeUserSettings({
        ...settings,
        ...nextSettings
      })
    )
  }

  const updateOutputFormat = (key: OutputFormatKey, enabled: boolean) => {
    updateSettings({
      outputFormats: {
        ...settings.outputFormats,
        [key]: enabled
      }
    })
  }

  const updateAllOutputFormats = (enabled: boolean) => {
    updateSettings({
      outputFormats: createOutputFormatSettings(enabled)
    })
  }

  const updateAdvancedPrecision = (
    key: keyof AdvancedPrecisionSettings,
    value: number
  ) => {
    updateSettings({
      advancedPrecision: {
        ...settings.advancedPrecision,
        [key]: value
      }
    })
  }

  const resetSettings = () => {
    setStoredSettings(defaultUserSettings)
    setIsResetPopoverOpen(false)
  }

  const areAllOutputFormatsSelected = outputFormatOptions.every(
    (format) => settings.outputFormats[format.key]
  )
  const areNoOutputFormatsSelected = outputFormatOptions.every(
    (format) => !settings.outputFormats[format.key]
  )

  return (
    <PageWrapper alignItems={'stretch'} justifyContent={'flex-start'}>
      <Stack gap={5} width={'100%'} maxWidth={'720px'} marginX={'auto'}>
        <Flex alignItems={'center'} gap={3}>
          <Box>
            <Heading textStyle={'2xl'}>Settings</Heading>
            <Text textStyle={'sm'} color={'fg.muted'}>
              Preferences sync through browser storage.
            </Text>
          </Box>
          <Popover.Root
            open={isResetPopoverOpen}
            onOpenChange={(event) => setIsResetPopoverOpen(event.open)}
            positioning={{ placement: 'bottom-end' }}
          >
            <Popover.Trigger asChild>
              <Button
                marginLeft={'auto'}
                disabled={isLoading}
                size={'sm'}
                variant={'surface'}
              >
                Reset defaults
              </Button>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner>
                <Popover.Content maxWidth={'280px'}>
                  <Popover.Arrow />
                  <Popover.Body>
                    <Stack gap={3}>
                      <Stack gap={1}>
                        <Popover.Title fontWeight={'semibold'}>
                          Reset defaults?
                        </Popover.Title>
                        <Text textStyle={'sm'} color={'fg.muted'}>
                          This will replace all settings with the default
                          values.
                        </Text>
                      </Stack>
                      <Flex justifyContent={'flex-end'} gap={2}>
                        <Button
                          onClick={() => setIsResetPopoverOpen(false)}
                          size={'sm'}
                          variant={'subtle'}
                        >
                          No
                        </Button>
                        <Button
                          colorPalette='red'
                          disabled={isLoading}
                          onClick={resetSettings}
                          size={'sm'}
                        >
                          Yes
                        </Button>
                      </Flex>
                    </Stack>
                  </Popover.Body>
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
        </Flex>

        <SettingsSection
          title='Preferred coordinate output'
          description='Sets the default coordinate display order.'
        >
          <SegmentGroup.Root
            size={'sm'}
            maxWidth={'fit-content'}
            value={settings.coordinateOrder}
            onValueChange={(event) =>
              updateSettings({
                coordinateOrder: event.value === 'xy' ? 'xy' : 'yx'
              })
            }
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={coordinateOrderOptions.items} />
          </SegmentGroup.Root>
        </SettingsSection>

        <SettingsSection
          title='Precision'
          description='Choose a general precision level or tune each format individually.'
          action={
            <SegmentGroup.Root
              flex={'none'}
              size={'xs'}
              value={settings.precisionMode}
              onValueChange={(event) =>
                updateSettings({
                  precisionMode:
                    event.value === 'advanced' ? 'advanced' : 'basic'
                })
              }
            >
              <SegmentGroup.Indicator />
              <SegmentGroup.Items
                items={[
                  { value: 'basic', label: 'Basic' },
                  { value: 'advanced', label: 'Advanced' }
                ]}
              />
            </SegmentGroup.Root>
          }
        >
          {settings.precisionMode === 'basic' ? (
            <Stack gap={1}>
              <Select.Root
                collection={basicPrecisionOptions}
                maxW={'calc(50% - var(--chakra-spacing-2))'}
                size={'sm'}
                value={[settings.basicPrecision]}
                onValueChange={(event) =>
                  updateSettings({
                    basicPrecision: (event.value[0] ??
                      'medium') as BasicPrecisionLevel
                  })
                }
                colorPalette='gray'
              >
                <Select.Control>
                  <Select.Trigger
                    borderRadius={'md'}
                    borderColor='colorPalette.muted'
                    bg='colorPalette.subtle'
                    color='colorPalette.fg'
                  >
                    <Select.ValueText />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator color='colorPalette.fg' />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner>
                    <Select.Content>
                      {basicPrecisionOptions.items.map((option) => (
                        <Select.Item item={option} key={option.value}>
                          {option.label}
                          <Select.ItemIndicator />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
              <Text textStyle={'xs'} color={'fg.muted'}>
                Some formats may not change at every precision level.
              </Text>
            </Stack>
          ) : (
            <Stack gap={4}>
              {advancedPrecisionOptions.map((option) => {
                const value = settings.advancedPrecision[option.key]

                return (
                  <PrecisionSlider
                    key={`${option.key}-${value}`}
                    option={option}
                    value={value}
                    onCommit={updateAdvancedPrecision}
                  />
                )
              })}
            </Stack>
          )}
        </SettingsSection>

        <SettingsSection
          title='Preferred output formats'
          description='Choose which conversion rows appear on the results page.'
          action={
            <Flex flex={'none'} gap={2}>
              <Button
                disabled={areAllOutputFormatsSelected}
                onClick={() => updateAllOutputFormats(true)}
                size={'xs'}
                variant={'subtle'}
              >
                Select all
              </Button>
              <Button
                disabled={areNoOutputFormatsSelected}
                onClick={() => updateAllOutputFormats(false)}
                size={'xs'}
                variant={'subtle'}
              >
                Deselect all
              </Button>
            </Flex>
          }
        >
          <SimpleGrid gap={2} columns={{ base: 1, sm: 2 }}>
            {outputFormatOptions.map((format) => (
              <Switch.Root
                key={format.key}
                gap={3}
                border={'1px solid'}
                borderColor={'border'}
                borderRadius={'lg'}
                background={'bg.muted'}
                paddingX={3}
                paddingY={2}
                size={'sm'}
                colorPalette='blue'
                checked={settings.outputFormats[format.key]}
                onCheckedChange={(event) =>
                  updateOutputFormat(format.key, event.checked === true)
                }
              >
                <Switch.Label textStyle={'sm'} fontWeight={'medium'} flex={1}>
                  {format.label}
                </Switch.Label>
                <Switch.HiddenInput />
                <Switch.Control />
              </Switch.Root>
            ))}
          </SimpleGrid>
        </SettingsSection>

        <SettingsSection title='Advanced'>
          <Stack gap={2}>
            <Switch.Root
              alignItems={'center'}
              colorPalette='blue'
              display={'flex'}
              gap={3}
              justifyContent={'space-between'}
              checked={settings.preserveAltitude}
              onCheckedChange={(event) =>
                updateSettings({
                  preserveAltitude: event.checked === true
                })
              }
            >
              <Switch.HiddenInput />
              <Switch.Label cursor={'pointer'} flex={1}>
                <Box as='span' display={'block'}>
                  <Text as='span' display={'block'} fontWeight={'medium'}>
                    Preserve altitude/elevation
                  </Text>
                  <Text
                    as='span'
                    textStyle={'sm'}
                    display={'block'}
                    color={'fg.muted'}
                  >
                    Keeps Z values in altitude-aware output formats.
                  </Text>
                </Box>
              </Switch.Label>
              <Switch.Control />
            </Switch.Root>

            <Switch.Root
              alignItems={'center'}
              colorPalette='blue'
              display={'flex'}
              gap={3}
              justifyContent={'space-between'}
              checked={settings.padDecimals}
              onCheckedChange={(event) =>
                updateSettings({
                  padDecimals: event.checked === true
                })
              }
            >
              <Switch.HiddenInput />
              <Switch.Label cursor={'pointer'} flex={1}>
                <Box as='span' display={'block'}>
                  <Text as='span' display={'block'} fontWeight={'medium'}>
                    Pad decimal places
                  </Text>
                  <Text
                    as='span'
                    textStyle={'sm'}
                    display={'block'}
                    color={'fg.muted'}
                  >
                    Shows trailing zeros up to the selected precision.
                  </Text>
                </Box>
              </Switch.Label>
              <Switch.Control />
            </Switch.Root>
          </Stack>
        </SettingsSection>

        {import.meta.env.DEV && (
          <SettingsSection
            title='Dev mode'
            description='Development-only controls for local builds.'
          >
            <Stack gap={2}>
              <Switch.Root
                alignItems={'center'}
                colorPalette='blue'
                display={'flex'}
                gap={3}
                justifyContent={'space-between'}
                checked={settings.enableProMode}
                onCheckedChange={(event) =>
                  updateSettings({
                    enableProMode: event.checked === true
                  })
                }
              >
                <Switch.HiddenInput />
                <Switch.Label cursor={'pointer'} flex={1}>
                  <Box as='span' display={'block'}>
                    <Text as='span' display={'block'} fontWeight={'medium'}>
                      Enable pro mode
                    </Text>
                    <Text
                      as='span'
                      textStyle={'sm'}
                      display={'block'}
                      color={'fg.muted'}
                    >
                      Shows pro-gated UI while developing.
                    </Text>
                  </Box>
                </Switch.Label>
                <Switch.Control />
              </Switch.Root>

              <Switch.Root
                alignItems={'center'}
                colorPalette='blue'
                display={'flex'}
                gap={3}
                justifyContent={'space-between'}
                checked={settings.showDebugTools}
                onCheckedChange={(event) =>
                  updateSettings({
                    showDebugTools: event.checked === true
                  })
                }
              >
                <Switch.HiddenInput />
                <Switch.Label cursor={'pointer'} flex={1}>
                  <Box as='span' display={'block'}>
                    <Text as='span' display={'block'} fontWeight={'medium'}>
                      Show dev/debugger tools
                    </Text>
                    <Text
                      as='span'
                      textStyle={'sm'}
                      display={'block'}
                      color={'fg.muted'}
                    >
                      Controls debug drawer visibility in debug builds.
                    </Text>
                  </Box>
                </Switch.Label>
                <Switch.Control />
              </Switch.Root>
            </Stack>
          </SettingsSection>
        )}
      </Stack>
    </PageWrapper>
  )
}
