export const outputFormatOptions = [
  { key: 'decimalDegrees', label: 'Decimal Degrees' },
  { key: 'ddm', label: 'DDM' },
  { key: 'packedDdm', label: 'Packed DDM' },
  { key: 'dms', label: 'DMS' },
  { key: 'packedDms', label: 'Packed DMS' },
  { key: 'utm', label: 'UTM' },
  { key: 'mgrs', label: 'MGRS' },
  { key: 'usng', label: 'USNG' },
  { key: 'maidenhead', label: 'Maidenhead' },
  { key: 'geohash', label: 'Geohash' },
  { key: 'plusCode', label: 'Plus Code' },
  { key: 'gars', label: 'GARS' },
  { key: 'georef', label: 'GEOREF' },
  { key: 'ecef', label: 'ECEF' },
  { key: 'geojson', label: 'GeoJSON' },
  { key: 'wkt', label: 'WKT' }
] as const

export type OutputFormatKey = (typeof outputFormatOptions)[number]['key']
export type CoordinateOrderPreference = 'yx' | 'xy'
export type OutputFormatSettings = Record<OutputFormatKey, boolean>
export type PrecisionMode = 'basic' | 'advanced'
export type BasicPrecisionLevel = 'low' | 'medium' | 'high'

export interface AdvancedPrecisionSettings {
  decimal: number
  dms: number
  ddm: number
  utm: number
  mgrs: number
  maidenhead: number
  geohash: number
  plusCode: number
  ecef: number
}

export interface UserSettings {
  coordinateOrder: CoordinateOrderPreference
  outputFormats: OutputFormatSettings
  precisionMode: PrecisionMode
  basicPrecision: BasicPrecisionLevel
  advancedPrecision: AdvancedPrecisionSettings
  padDecimals: boolean
  preserveAltitude: boolean
  showDebugTools: boolean
  enableProMode: boolean
}

type UserSettingsInput = Partial<
  Omit<UserSettings, 'advancedPrecision' | 'outputFormats'>
> & {
  decimalPrecision?: number
  advancedPrecision?: Partial<AdvancedPrecisionSettings>
  outputFormats?: Partial<OutputFormatSettings>
}

const outputFormatKeys = outputFormatOptions.map(({ key }) => key)

export const createOutputFormatSettings = (
  enabled: boolean
): OutputFormatSettings =>
  outputFormatKeys.reduce(
    (formats, key) => ({ ...formats, [key]: enabled }),
    {} as OutputFormatSettings
  )

export const defaultOutputFormats = createOutputFormatSettings(true)

export const defaultUserSettings: UserSettings = {
  coordinateOrder: 'yx',
  outputFormats: defaultOutputFormats,
  precisionMode: 'basic',
  basicPrecision: 'medium',
  advancedPrecision: {
    decimal: 5,
    dms: 1,
    ddm: 3,
    utm: 0,
    mgrs: 10,
    maidenhead: 12,
    geohash: 10,
    plusCode: 12,
    ecef: 0
  },
  padDecimals: false,
  preserveAltitude: true,
  showDebugTools: true,
  enableProMode: true
}

export const basicPrecisionPresets: Record<
  BasicPrecisionLevel,
  AdvancedPrecisionSettings
> = {
  low: {
    decimal: 3,
    dms: 0,
    ddm: 1,
    utm: 0,
    mgrs: 6,
    maidenhead: 8,
    geohash: 7,
    plusCode: 8,
    ecef: 0
  },
  medium: defaultUserSettings.advancedPrecision,
  high: {
    decimal: 7,
    dms: 3,
    ddm: 5,
    utm: 2,
    mgrs: 10,
    maidenhead: 14,
    geohash: 12,
    plusCode: 15,
    ecef: 2
  }
}

export const advancedPrecisionOptions = [
  {
    key: 'decimal',
    label: 'Decimal Degrees (DD)',
    valueLabel: 'Decimal places',
    min: 0,
    max: 15,
    step: 1
  },
  {
    key: 'dms',
    label: 'DMS',
    valueLabel: 'Seconds decimal places',
    min: 0,
    max: 6,
    step: 1
  },
  {
    key: 'ddm',
    label: 'DDM',
    valueLabel: 'Minutes decimal places',
    min: 0,
    max: 8,
    step: 1
  },
  {
    key: 'utm',
    label: 'UTM',
    valueLabel: 'Easting/Northing decimals',
    min: 0,
    max: 3,
    step: 1
  },
  {
    key: 'mgrs',
    label: 'MGRS',
    valueLabel: 'Grid precision digits',
    min: 2,
    max: 10,
    step: 2
  },
  {
    key: 'geohash',
    label: 'Geohash',
    valueLabel: 'Character length',
    min: 1,
    max: 15,
    step: 1
  },
  {
    key: 'plusCode',
    label: 'Plus Code',
    valueLabel: 'Code length',
    min: 2,
    max: 15,
    step: 1
  },
  {
    key: 'maidenhead',
    label: 'Maidenhead',
    valueLabel: 'Character length',
    min: 4,
    max: 14,
    step: 2
  },
  {
    key: 'ecef',
    label: 'ECEF',
    valueLabel: 'Decimal places for X/Y/Z',
    min: 0,
    max: 3,
    step: 1
  }
] as const satisfies ReadonlyArray<{
  key: keyof AdvancedPrecisionSettings
  label: string
  valueLabel: string
  min: number
  max: number
  step: number
}>

const clampNumber = (
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  step: number
): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  const rounded = Math.round(value / step) * step

  return Math.min(max, Math.max(min, rounded))
}

const normalizeAdvancedPrecision = (
  settings?: UserSettingsInput | null
): AdvancedPrecisionSettings => {
  return advancedPrecisionOptions.reduce((precision, option) => {
    const storedValue =
      option.key === 'decimal'
        ? (settings?.advancedPrecision?.decimal ?? settings?.decimalPrecision)
        : settings?.advancedPrecision?.[option.key]

    const normalizedValue = clampNumber(
      storedValue,
      defaultUserSettings.advancedPrecision[option.key],
      option.min,
      option.max,
      option.step
    )

    return {
      ...precision,
      [option.key]:
        option.key === 'plusCode' &&
        normalizedValue < 10 &&
        normalizedValue % 2 === 1
          ? normalizedValue === 9
            ? 10
            : normalizedValue + 1
          : normalizedValue
    }
  }, {} as AdvancedPrecisionSettings)
}

const normalizeBasicPrecision = (value: unknown): BasicPrecisionLevel => {
  if (value === 'low') return 'low'
  if (value === 'high') return 'high'

  return defaultUserSettings.basicPrecision
}

export const normalizeUserSettings = (
  settings?: UserSettingsInput | null
): UserSettings => {
  const outputFormats = outputFormatKeys.reduce((formats, key) => {
    const storedValue = settings?.outputFormats?.[key]

    return {
      ...formats,
      [key]:
        typeof storedValue === 'boolean'
          ? storedValue
          : defaultOutputFormats[key]
    }
  }, {} as OutputFormatSettings)

  return {
    coordinateOrder:
      settings?.coordinateOrder === 'xy'
        ? 'xy'
        : defaultUserSettings.coordinateOrder,
    outputFormats,
    precisionMode:
      settings?.precisionMode === 'advanced'
        ? 'advanced'
        : defaultUserSettings.precisionMode,
    basicPrecision: normalizeBasicPrecision(settings?.basicPrecision),
    advancedPrecision: normalizeAdvancedPrecision(settings),
    padDecimals:
      typeof settings?.padDecimals === 'boolean'
        ? settings.padDecimals
        : defaultUserSettings.padDecimals,
    preserveAltitude:
      typeof settings?.preserveAltitude === 'boolean'
        ? settings.preserveAltitude
        : defaultUserSettings.preserveAltitude,
    showDebugTools:
      typeof settings?.showDebugTools === 'boolean'
        ? settings.showDebugTools
        : defaultUserSettings.showDebugTools,
    enableProMode:
      typeof settings?.enableProMode === 'boolean'
        ? settings.enableProMode
        : defaultUserSettings.enableProMode
  }
}

export const getEffectivePrecision = (
  settings: UserSettings
): AdvancedPrecisionSettings =>
  settings.precisionMode === 'basic'
    ? basicPrecisionPresets[settings.basicPrecision]
    : settings.advancedPrecision
