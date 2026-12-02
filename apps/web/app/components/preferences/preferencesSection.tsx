import { useState } from 'react'
import { SettingRow, SettingsSection } from '@/components/app'
import {
  segmentStyle,
  trackRowStyle,
  TrackStack
} from '@/components/bulk/railSection'
import {
  formatGroups,
  outputFormatAbbrs
} from '@/components/landing/heroConverterState'
import { AxisChip, FmtTag } from '@/components/landing/primitives'
import {
  Button,
  Flex,
  HStack,
  Popover,
  Portal,
  SegmentGroup,
  SimpleGrid,
  Slider,
  Span,
  Stack,
  Switch,
  Text
} from '@chakra-ui/react'
import {
  advancedPrecisionOptions,
  createOutputFormatSettings,
  defaultCoordinatePreferences,
  normalizeCoordinatePreferences,
  outputFormatOptions,
  type AdvancedPrecisionSettings,
  type AxisOrder,
  type BasicPrecisionLevel,
  type CoordinatePreferences,
  type CoordinatePreferencesInput,
  type OutputFormatKey,
  type PrecisionMode
} from '@geoswap/core'
import { href, useFetcher } from 'react-router'

// What the preferences route's action answers a save with.
export type PreferencesActionData = { ok: true } | { error: string }

const orderItems: Array<{ label: string; value: AxisOrder }> = [
  { value: 'yx', label: 'Lat, Lng' },
  { value: 'xy', label: 'Lng, Lat' }
]

const precisionModeItems: Array<{ label: string; value: PrecisionMode }> = [
  { value: 'basic', label: 'Basic' },
  { value: 'advanced', label: 'Per format' }
]

const precisionItems: Array<{ label: string; value: BasicPrecisionLevel }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' }
]

const precisionNotes: Record<BasicPrecisionLevel, string> = {
  low: 'Rounded to about 100 m.',
  medium: 'Rounded to about 1 m.',
  high: 'Rounded to about 1 cm.'
}

// The converter's names where the short label would only repeat the tag.
const formatNames: Partial<Record<OutputFormatKey, string>> = {
  ddm: 'Deg Dec Min',
  dms: 'Deg Min Sec'
}

// The formats in the converter's groups and order, so the switches read in
// the same sequence as the Convert page's rows.
const formatSwitchGroups = formatGroups.map((abbrs) =>
  abbrs.flatMap((abbr) =>
    outputFormatOptions.filter(({ key }) => outputFormatAbbrs[key] === abbr)
  )
)

// Both sides normalized, so their keys are in the same order.
const defaultSnapshot = JSON.stringify(
  normalizeCoordinatePreferences(defaultCoordinatePreferences)
)

const isDefault = (preferences: CoordinatePreferences) =>
  JSON.stringify(normalizeCoordinatePreferences(preferences)) ===
  defaultSnapshot

type AdvancedPrecisionOption = (typeof advancedPrecisionOptions)[number]

// Saves when the thumb is let go rather than on every step of a drag.
const PrecisionSlider = ({
  onCommit,
  option,
  value
}: {
  onCommit: (key: keyof AdvancedPrecisionSettings, value: number) => void
  option: AdvancedPrecisionOption
  value: number
}) => (
  <Slider.Root
    alignItems='center'
    flexDirection='row'
    gap={3}
    width={{ base: 'full', sm: '220px' }}
    colorPalette='blue'
    defaultValue={[value]}
    max={option.max}
    min={option.min}
    onValueChangeEnd={(details) => onCommit(option.key, details.value[0])}
    size='sm'
    step={option.step}
  >
    <Slider.Control flex={1}>
      <Slider.Track>
        <Slider.Range />
      </Slider.Track>
      <Slider.Thumbs />
    </Slider.Control>
    <Slider.ValueText
      width='6'
      fontFamily='mono'
      fontSize='13px'
      textAlign='end'
    />
  </Slider.Root>
)

const ResetButton = ({
  disabled,
  onReset
}: {
  disabled: boolean
  onReset: () => void
}) => {
  const [open, setOpen] = useState(false)

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: 'bottom-end' }}
    >
      <Popover.Trigger asChild>
        <Button disabled={disabled} size='xs' variant='outline'>
          Reset to defaults
        </Button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content maxWidth='280px'>
            <Popover.Arrow />
            <Popover.Body>
              <Stack gap={3}>
                <Stack gap={1}>
                  <Popover.Title fontWeight='semibold'>
                    Reset preferences?
                  </Popover.Title>
                  <Text color='fg.muted' fontSize='sm'>
                    Every preference goes back to its default value.
                  </Text>
                </Stack>
                <Flex justifyContent='flex-end' gap={2}>
                  <Button
                    onClick={() => setOpen(false)}
                    size='sm'
                    variant='ghost'
                  >
                    Cancel
                  </Button>
                  <Button
                    colorPalette='red'
                    onClick={() => {
                      onReset()
                      setOpen(false)
                    }}
                    size='sm'
                  >
                    Reset
                  </Button>
                </Flex>
              </Stack>
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}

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
        action: href('/preferences'),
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
    <ResetButton
      disabled={isDefault(preferences)}
      onReset={() => save(defaultCoordinatePreferences)}
    />
  )
}

// The coordinate preferences, the same settings as the extension's. Each
// change saves at once and shows before the save finishes.
export const PreferencesSection = ({
  preferences: saved
}: {
  preferences: CoordinatePreferences
}) => {
  const { preferences, save, saveError } = usePreferences(saved)
  const shownCount = outputFormatOptions.filter(
    ({ key }) => preferences.outputFormats[key]
  ).length

  return (
    <>
      {saveError ? (
        <Text color='red.fg' fontSize='sm' role='alert'>
          {saveError}
        </Text>
      ) : null}
      <SettingsSection label='Display'>
        <SettingRow
          description='The default display order for coordinates.'
          title='Axis order'
          wide
        >
          <SegmentGroup.Root
            {...segmentStyle}
            aria-label='Axis order'
            onValueChange={(details) =>
              save({ coordinateOrder: details.value === 'xy' ? 'xy' : 'yx' })
            }
            size='xs'
            value={preferences.coordinateOrder}
          >
            <SegmentGroup.Indicator />
            {orderItems.map((item) => (
              <SegmentGroup.Item key={item.value} value={item.value}>
                <SegmentGroup.ItemText>{item.label}</SegmentGroup.ItemText>
                <AxisChip kind={item.value} />
                <SegmentGroup.ItemHiddenInput />
              </SegmentGroup.Item>
            ))}
          </SegmentGroup.Root>
        </SettingRow>
        <Switch.Root
          checked={preferences.preserveAltitude}
          colorPalette='blue'
          onCheckedChange={(details) =>
            save({ preserveAltitude: details.checked === true })
          }
          size='sm'
          asChild
        >
          <SettingRow
            as='label'
            description='Keeps Z values in formats that support altitude.'
            title='Keep altitude'
            cursor='pointer'
          >
            <Switch.HiddenInput aria-label='Keep altitude' />
            <Switch.Control />
          </SettingRow>
        </Switch.Root>
        <Switch.Root
          checked={preferences.padDecimals}
          colorPalette='blue'
          onCheckedChange={(details) =>
            save({ padDecimals: details.checked === true })
          }
          size='sm'
          asChild
        >
          <SettingRow
            as='label'
            description='Shows trailing zeros up to your precision.'
            title='Pad decimals'
            cursor='pointer'
          >
            <Switch.HiddenInput aria-label='Pad decimals' />
            <Switch.Control />
          </SettingRow>
        </Switch.Root>
      </SettingsSection>

      <SettingsSection label='Precision'>
        <SettingRow
          description='Round every format to one level, or set each format on its own.'
          title='Mode'
          wide
        >
          <SegmentGroup.Root
            {...segmentStyle}
            aria-label='Precision mode'
            onValueChange={(details) =>
              save({
                precisionMode:
                  details.value === 'advanced' ? 'advanced' : 'basic'
              })
            }
            size='xs'
            value={preferences.precisionMode}
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={precisionModeItems} />
          </SegmentGroup.Root>
        </SettingRow>
        {preferences.precisionMode === 'basic' ? (
          <SettingRow
            description={`${precisionNotes[preferences.basicPrecision]} Some formats don’t change at every level.`}
            title='Level'
            wide
          >
            <SegmentGroup.Root
              {...segmentStyle}
              aria-label='Precision level'
              onValueChange={(details) =>
                save({ basicPrecision: details.value as BasicPrecisionLevel })
              }
              size='xs'
              value={preferences.basicPrecision}
            >
              <SegmentGroup.Indicator />
              <SegmentGroup.Items items={precisionItems} />
            </SegmentGroup.Root>
          </SettingRow>
        ) : (
          advancedPrecisionOptions.map((option) => {
            const value = preferences.advancedPrecision[option.key]

            return (
              <SettingRow
                key={option.key}
                description={option.valueLabel}
                title={option.label}
                wide
              >
                <PrecisionSlider
                  // Remounts when the saved value changes, e.g. on reset.
                  key={value}
                  onCommit={(key, next) =>
                    save({
                      advancedPrecision: {
                        ...preferences.advancedPrecision,
                        [key]: next
                      }
                    })
                  }
                  option={option}
                  value={value}
                />
              </SettingRow>
            )
          })
        )}
      </SettingsSection>

      <SettingsSection
        aside={
          <HStack gap={1}>
            <Button
              disabled={shownCount === outputFormatOptions.length}
              onClick={() =>
                save({ outputFormats: createOutputFormatSettings(true) })
              }
              size='2xs'
              variant='ghost'
            >
              Show all
            </Button>
            <Button
              disabled={shownCount === 0}
              onClick={() =>
                save({ outputFormats: createOutputFormatSettings(false) })
              }
              size='2xs'
              variant='ghost'
            >
              Hide all
            </Button>
            <Span paddingStart={1} color='fg.muted' fontSize='xs'>
              {shownCount} of {outputFormatOptions.length}
            </Span>
          </HStack>
        }
        label='Output formats'
      >
        <Stack gap={3} padding={3}>
          <Text color='fg.muted' fontSize='13px'>
            The conversions the Convert page shows.
          </Text>
          <SimpleGrid alignItems='start' gap={3} columns={{ base: 1, md: 2 }}>
            {formatSwitchGroups.map((group) => (
              <TrackStack key={group[0].key}>
                {group.map((format) => {
                  const checked = preferences.outputFormats[format.key]

                  return (
                    <Switch.Root
                      key={format.key}
                      {...trackRowStyle(checked)}
                      display='flex'
                      checked={checked}
                      colorPalette='blue'
                      cursor='pointer'
                      onCheckedChange={(details) =>
                        save({
                          outputFormats: {
                            ...preferences.outputFormats,
                            [format.key]: details.checked === true
                          }
                        })
                      }
                      rounded='md'
                      size='sm'
                    >
                      <Switch.HiddenInput />
                      <FmtTag
                        justifyContent='center'
                        flexShrink={0}
                        width='12'
                        textTransform='uppercase'
                        colorPalette={checked ? 'blue' : 'gray'}
                      >
                        {outputFormatAbbrs[format.key]}
                      </FmtTag>
                      <Switch.Label
                        flex={1}
                        color={checked ? 'fg' : 'fg.muted'}
                        fontSize='13px'
                        fontWeight='normal'
                        cursor='pointer'
                      >
                        {formatNames[format.key] ?? format.label}
                      </Switch.Label>
                      <Switch.Control />
                    </Switch.Root>
                  )
                })}
              </TrackStack>
            ))}
          </SimpleGrid>
        </Stack>
      </SettingsSection>
    </>
  )
}
