import {
  buildConversionRows,
  parseWithFormatFallback,
  type AxisOrder
} from 'geoswap'
import { LngLat } from 'maplibre-gl'
import { describe, expect, it } from 'vitest'

import {
  createOutputFormatSettings,
  normalizeCoordinatePreferences,
  preferenceParseOptions
} from '../preferences'
import {
  convertedInputFrom,
  defaultHeroSample,
  fallbackNote,
  flipAxisOrderState,
  formatHintFor,
  formatMapPointInput,
  groupFormatRows,
  heroAxisRows,
  heroConversionRows,
  heroSamples,
  isUnchangedSubmission,
  nextReadingSelection,
  readingsFor,
  readingsNote,
  rowDisplayFor,
  submitHeroInput,
  syncAxisOrderState,
  visibleFormatRows
} from './readings'

const sample = (tab: string) => {
  const found = heroSamples.find((s) => s.tab === tab)
  if (!found) throw new Error(`missing sample ${tab}`)
  return found.raw
}

describe('hero converter samples', () => {
  it('offers the four design chips, defaulting to the ambiguous one', () => {
    expect(heroSamples.map((s) => s.tab)).toEqual([
      'Decimal',
      'DMS',
      'MGRS',
      'Ambiguous'
    ])
    expect(defaultHeroSample.raw).toBe('31.1342, 29.9794')
  })

  it('converts every sample for real', () => {
    for (const { raw } of heroSamples) {
      expect(readingsFor(submitHeroInput(raw)).length).toBeGreaterThan(0)
    }
  })
})

describe('formatHintFor', () => {
  it('follows the input while typing without parsing', () => {
    expect(formatHintFor(sample('MGRS'))).toBe('MGRS')
    expect(formatHintFor(sample('DMS'))).toBe('DMS')
  })

  it('clears for empty input and defaults junk to decimal degrees', () => {
    expect(formatHintFor('   ')).toBe('Unknown')
    expect(formatHintFor('???')).toBe('DD')
  })
})

describe('submitHeroInput', () => {
  it('keeps the altitude in the suggested format and submitted readings', () => {
    const input = '40;74;250m'
    expect(formatHintFor(input)).toBe('DD')
    expect(readingsFor(submitHeroInput(input))).toMatchObject([
      { lat: 40, lng: 74, output: { decimal: { altitude: 250 } } },
      { lat: 74, lng: 40, output: { decimal: { altitude: 250 } } }
    ])
  })

  it.each([
    ['N40,W74,250', 'POINT Z (-74 40 250)'],
    ['40N74W', 'POINT (-74 40)'],
    ['31d08m03.12S E 29d58m45.84', 'POINT (29.9794 -31.1342)']
  ])('maps a single directed reading for %s', (input, wkt) => {
    expect(readingsFor(submitHeroInput(input))).toMatchObject([
      { output: { wkt } }
    ])
  })

  it.each(['40;74;250ft', '(40;74;250ft)', '40N 74E 250ft'])(
    'keeps unsupported altitude units in %s out of the map',
    (input) => {
      const submitted = submitHeroInput(input)
      expect(readingsFor(submitted)).toEqual([])
      expect(submitted.parseResult).toMatchObject({
        error: { code: 'INVALID_FORMAT' }
      })
    }
  )

  it('parses with the chosen format', () => {
    const { parseResult, fallbackInfo } = submitHeroInput(
      sample('MGRS'),
      'MGRS'
    )
    expect(fallbackInfo).toBeUndefined()
    expect('error' in parseResult).toBe(false)
  })

  it('falls back to the detected format when the chosen one fails', () => {
    const { fallbackInfo } = submitHeroInput(sample('MGRS'), 'DD')
    expect(fallbackInfo).toMatchObject({
      selectedFormat: 'DD',
      detectedFormat: 'MGRS'
    })
  })
})

describe('map point conversion', () => {
  it('converts a clicked point as one labeled decimal-degree reading', () => {
    // Both orders are in range here, so only the labels keep it one reading.
    const coordinate = formatMapPointInput(new LngLat(29.9794123, 31.1342456))
    expect(coordinate).toBe('lat: 31.134246, lng: 29.979412')

    const readings = readingsFor(submitHeroInput(coordinate))
    expect(readings).toHaveLength(1)
    expect(readings[0]).toMatchObject({
      lat: 31.134246,
      lng: 29.979412,
      order: 'Lat, Lng',
      output: { detectedFormat: 'DD' }
    })
  })

  it('wraps repeated worlds and rounds near-zero values without a sign', () => {
    const coordinate = formatMapPointInput(new LngLat(540.25, -0.0000001))
    expect(coordinate).toBe('lat: 0, lng: -179.75')
    expect(readingsFor(submitHeroInput(coordinate))).toMatchObject([
      { lat: 0, lng: -179.75 }
    ])
  })

  it.each([-180, 180, 540])('reads an antimeridian pick at %s', (lng) => {
    const readings = readingsFor(
      submitHeroInput(formatMapPointInput(new LngLat(lng, -15)))
    )
    expect(readings).toHaveLength(1)
    expect(readings[0].lat).toBe(-15)
    expect(Math.abs(readings[0].lng)).toBe(180)
  })
})

describe('readingsFor', () => {
  it('labels both UTM conventions without reversing the coordinate pair', () => {
    const submission = submitHeroInput('554577,4183342,10S')
    expect(readingsFor(submission)).toMatchObject([
      {
        letter: 'A',
        color: 'lime',
        utmConvention: 'Hemisphere S',
        coordinate: '-52.497323, -122.196057'
      },
      {
        letter: 'B',
        color: 'blue',
        utmConvention: 'Band S (north)',
        coordinate: '37.795819, -122.380093'
      }
    ])
    expect(readingsNote(submission)).toContain(
      'southern hemisphere or latitude band S'
    )
  })

  it('colours readings by axis order: Lat, Lng lime and Lng, Lat blue', () => {
    const [latFirst] = readingsFor(submitHeroInput('31.1342 N, 29.9794 W'))
    const [lngFirst] = readingsFor(submitHeroInput('29.9794 W, 31.1342 N'))

    expect(latFirst).toMatchObject({ order: 'Lat, Lng', color: 'lime' })
    expect(lngFirst).toMatchObject({ order: 'Lng, Lat', color: 'blue' })
  })

  it('plots both orders of an ambiguous pair, latitude first as A', () => {
    const [a, b] = readingsFor(submitHeroInput(sample('Ambiguous')))

    expect(a).toMatchObject({
      letter: 'A',
      color: 'lime',
      order: 'Lat, Lng',
      coordinate: '31.1342, 29.9794',
      place: 'Alexandria, Egypt'
    })
    expect(b).toMatchObject({
      letter: 'B',
      color: 'blue',
      order: 'Lng, Lat',
      coordinate: '31.1342, 29.9794',
      place: 'Great Pyramid of Giza, Egypt'
    })
  })

  it('shows each reading in its own order, so both match the input', () => {
    const readings = readingsFor(submitHeroInput('12, 22'))

    expect(
      readings.map(({ order, coordinate }) => `${order}: ${coordinate}`)
    ).toEqual(['Lat, Lng: 12, 22', 'Lng, Lat: 12, 22'])
  })

  it('returns one reading for an unambiguous input', () => {
    const readings = readingsFor(submitHeroInput(sample('Decimal')))

    expect(readings).toHaveLength(1)
    expect(readings[0]).toMatchObject({
      letter: 'A',
      order: 'Lat, Lng',
      place: 'Great Pyramid of Giza, Egypt'
    })
  })

  it('falls back to a reading label for unknown places', () => {
    const [reading] = readingsFor(submitHeroInput('51.5074 N, 0.1278 W'))

    expect(reading.place).toBe('Reading A')
  })

  it('returns no readings for invalid input', () => {
    expect(readingsFor(submitHeroInput('hello'))).toEqual([])
  })

  it('converts the selected reading to all 16 output formats', () => {
    const [reading] = readingsFor(submitHeroInput(sample('MGRS')))

    expect(buildConversionRows(reading.output)).toHaveLength(16)
  })
})

describe('readingsNote', () => {
  it('explains why equal axes have only one reading', () => {
    const submission = submitHeroInput('0, 0')
    expect(readingsFor(submission)).toHaveLength(1)
    expect(readingsNote(submission)).toContain(
      'Both orders point to the same location.'
    )
  })

  it('explains the ambiguity', () => {
    expect(readingsNote(submitHeroInput(sample('Ambiguous')))).toMatch(
      /Both orders are in range/
    )
  })

  it('names the detected format and axis order', () => {
    expect(readingsNote(submitHeroInput(sample('Decimal')))).toBe(
      'Detected Decimal Degrees. Read as latitude, longitude.'
    )
    expect(readingsNote(submitHeroInput(sample('MGRS')))).toMatch(
      /^Detected MGRS\. Axis order does not apply/
    )
  })

  it('explains a successful fallback even when both readings are valid', () => {
    const submission = parseWithFormatFallback(sample('Ambiguous'), 'MGRS')

    expect(readingsFor(submission)).toHaveLength(2)
    expect(fallbackNote(submission)).toBe(
      "Couldn't read this as MGRS, so it was read as Decimal Degrees."
    )
    expect(readingsNote(submission)).toBe(
      'Both orders are in range, so both readings are plotted. Pick the one you meant.'
    )
  })

  it('has no fallback warning when the chosen format fits', () => {
    expect(fallbackNote(submitHeroInput(sample('Decimal')))).toBeNull()
  })

  it('passes the parser error message through', () => {
    const submission = submitHeroInput('hello')

    expect('error' in submission.parseResult).toBe(true)
    if (!('error' in submission.parseResult)) return
    expect(readingsNote(submission)).toBe(submission.parseResult.error.message)
  })
})

describe('heroConversionRows', () => {
  const [reading] = readingsFor(submitHeroInput(sample('Decimal')))
  const valueOf = (axis: AxisOrder, abbr: string) =>
    heroConversionRows(reading.output, axis).find((row) => row.abbr === abbr)

  it('keeps all 16 formats and labels decimal degrees with its order', () => {
    expect(heroConversionRows(reading.output, 'yx')).toHaveLength(16)
    expect(valueOf('yx', 'DD')).toMatchObject({
      label: 'Latitude, Longitude',
      value: '29.9794, 31.1342'
    })
  })

  it('flips the pair formats and leaves grid formats alone', () => {
    expect(valueOf('xy', 'DD')).toMatchObject({
      label: 'Longitude, Latitude',
      value: '31.1342, 29.9794'
    })
    expect(valueOf('xy', 'DMS')?.value).toMatch(/^31° .* E, 29° .* N$/)
    expect(valueOf('xy', 'MGRS')).toEqual(valueOf('yx', 'MGRS'))
  })

  it('lists the formats in the previous demo order', () => {
    expect(
      heroConversionRows(reading.output, 'yx').map((row) => row.abbr)
    ).toEqual([
      'DD',
      'DDM',
      'DMS',
      'PDDM',
      'PDMS',
      'UTM',
      'MGRS',
      'USNG',
      'GRID',
      'GEO',
      'PLUS',
      'GARS',
      'GEOREF',
      'ECEF',
      'JSON',
      'WKT'
    ])
  })

  it('labels the UTM row UPS for a polar point and keeps its UTM tag', () => {
    const [polar] = readingsFor(
      parseWithFormatFallback('85 N, 10 W', 'Unknown')
    )
    const utmRow = (output: typeof polar.output) =>
      heroConversionRows(output, 'yx').find((row) => row.abbr === 'UTM')

    expect(utmRow(polar.output)).toMatchObject({
      label: 'UPS',
      value: 'Y 1903545.84mE 1452981.25mN'
    })
    expect(utmRow(reading.output)?.label).toBe('UTM')
  })

  it('badges each value with its axis order', () => {
    expect(valueOf('yx', 'DD')?.badge).toBe('Y, X')
    expect(valueOf('xy', 'DMS')?.badge).toBe('X, Y')
    expect(valueOf('yx', 'ECEF')?.badge).toBe('X, Y, Z')
    expect(valueOf('yx', 'MGRS')?.badge).toBeUndefined()
  })
})

describe('heroAxisRows', () => {
  const [reading] = readingsFor(submitHeroInput(sample('Decimal')))

  it('gives latitude and longitude as separate values, latitude first', () => {
    expect(heroAxisRows(reading.output)).toEqual([
      { label: 'Latitude', abbr: 'LAT', badge: 'Y', value: '29.9794' },
      { label: 'Longitude', abbr: 'LNG', badge: 'X', value: '31.1342' }
    ])
  })

  it('adds altitude as its own value when the input has one', () => {
    const [withAltitude] = readingsFor(submitHeroInput('40.5 N, 79.5 W, 250'))
    expect(heroAxisRows(withAltitude.output)).toEqual([
      { label: 'Latitude', abbr: 'LAT', badge: 'Y', value: '40.5' },
      { label: 'Longitude', abbr: 'LNG', badge: 'X', value: '-79.5' },
      { label: 'Altitude', abbr: 'ALT', badge: 'Z', value: '250' }
    ])
  })
})

describe('groupFormatRows', () => {
  it("splits the 16 formats into the extension's four groups, in order", () => {
    const [reading] = readingsFor(submitHeroInput(sample('Decimal')))
    const groups = groupFormatRows(heroConversionRows(reading.output, 'yx'))
    expect(groups.map((rows) => rows.map((row) => row.abbr))).toEqual([
      ['DD', 'DDM', 'DMS', 'PDDM', 'PDMS'],
      ['UTM', 'MGRS', 'USNG'],
      ['GRID', 'GEO', 'PLUS', 'GARS', 'GEOREF'],
      ['ECEF', 'JSON', 'WKT']
    ])
  })
})

describe('signed-in preferences', () => {
  it('parses with the preferred precision', () => {
    const options = preferenceParseOptions(
      normalizeCoordinatePreferences({ basicPrecision: 'low' })
    )
    const [reading] = readingsFor(
      submitHeroInput('39.952612 N, 75.165234 W', 'DD', options)
    )
    const dms = heroConversionRows(reading.output, 'yx').find(
      (row) => row.abbr === 'DMS'
    )

    // Low precision: whole seconds.
    expect(dms?.value).toBe(`39° 57' 9" N, 75° 9' 55" W`)
  })

  it('prints decimal and ECEF values at the preferred precision', () => {
    const display = rowDisplayFor(
      normalizeCoordinatePreferences({
        precisionMode: 'advanced',
        advancedPrecision: { decimal: 2, ecef: 0 },
        padDecimals: true
      })
    )
    const [reading] = readingsFor(submitHeroInput('40.5 N, 79.5 W'))
    const rows = heroConversionRows(reading.output, 'yx', display)

    expect(
      heroAxisRows(reading.output, display).map((row) => row.value)
    ).toEqual(['40.50', '-79.50'])
    expect(rows.find((row) => row.abbr === 'DD')?.value).toBe('40.50, -79.50')
    expect(rows.find((row) => row.abbr === 'ECEF')?.value).toMatch(
      /^-?\d+, -?\d+, -?\d+$/
    )
  })

  it('keeps only the formats switched on', () => {
    const [reading] = readingsFor(submitHeroInput(sample('Decimal')))
    const rows = heroConversionRows(reading.output, 'yx')
    const outputFormats = {
      ...createOutputFormatSettings(false),
      mgrs: true,
      geojson: true
    }

    expect(
      visibleFormatRows(rows, outputFormats).map((row) => row.abbr)
    ).toEqual(['MGRS', 'JSON'])
    expect(
      visibleFormatRows(rows, createOutputFormatSettings(true))
    ).toHaveLength(16)
  })
})

describe('isUnchangedSubmission', () => {
  const last = { input: '40.446, -79.982', format: 'DD' as const }

  it('treats the same input and format as unchanged', () => {
    expect(isUnchangedSubmission(last, { ...last })).toBe(true)
  })

  it('ignores surrounding whitespace', () => {
    expect(
      isUnchangedSubmission(last, { ...last, input: '  40.446, -79.982 ' })
    ).toBe(true)
  })

  it('treats a new input as changed', () => {
    expect(
      isUnchangedSubmission(last, { ...last, input: '40.446, -79.983' })
    ).toBe(false)
  })

  it('treats a new format as changed', () => {
    expect(isUnchangedSubmission(last, { ...last, format: 'DMS' })).toBe(false)
  })
})

describe('convertedInputFrom', () => {
  it('shows a submission as the workspace does, trimming the input', () => {
    const submission = submitHeroInput('31.1342, 29.9794')
    const converted = convertedInputFrom(' 31.1342, 29.9794 ', submission)

    expect(converted.input).toBe('31.1342, 29.9794')
    expect(converted.readings).toEqual(readingsFor(submission))
    expect(converted.note).toBe(readingsNote(submission))
    expect(converted.fallback).toBeNull()
  })

  it('carries a format fallback warning', () => {
    const submission = submitHeroInput('36R UU 19994 17967', 'DD')

    expect(convertedInputFrom('36R UU 19994 17967', submission).fallback).toBe(
      fallbackNote(submission)
    )
  })
})

describe('syncAxisOrderState and flipAxisOrderState', () => {
  it('updates axis order immediately when preferred order changes', () => {
    const initial = { preferred: 'yx' as const, order: 'yx' as const }
    const next = syncAxisOrderState(initial, 'xy')

    expect(next).toEqual({ preferred: 'xy', order: 'xy' })
    expect(syncAxisOrderState(next, 'xy')).toBe(next)
  })

  it('keeps a local flip while preferred order is unchanged', () => {
    const initial = { preferred: 'yx' as const, order: 'yx' as const }
    const flipped = flipAxisOrderState(initial, 'yx')

    expect(flipped).toEqual({ preferred: 'yx', order: 'xy' })
    expect(syncAxisOrderState(flipped, 'yx')).toBe(flipped)
  })

  it('does not resurrect an old flip after preferred order changes and reverts', () => {
    const flipped = flipAxisOrderState({ preferred: 'yx', order: 'yx' }, 'yx')
    const changed = syncAxisOrderState(flipped, 'xy')
    const reverted = syncAxisOrderState(changed, 'yx')

    expect(changed).toEqual({ preferred: 'xy', order: 'xy' })
    expect(reverted).toEqual({ preferred: 'yx', order: 'yx' })
  })
})

describe('nextReadingSelection', () => {
  it('preserves selected reading and focus when preferences change on the same input', () => {
    const first = convertedInputFrom(
      '31.1342, 29.9794',
      submitHeroInput('31.1342, 29.9794')
    )
    const updated = convertedInputFrom(
      '31.1342, 29.9794',
      submitHeroInput('31.1342, 29.9794')
    )
    const focus = { index: 1, count: 1 }

    const next = nextReadingSelection(
      { result: first, selected: 1, focus },
      updated
    )

    expect(next).toEqual({ result: updated, selected: 1, focus })
  })

  it('resets to the first reading when the input changes or readings shrink', () => {
    const ambiguous = convertedInputFrom(
      '31.1342, 29.9794',
      submitHeroInput('31.1342, 29.9794')
    )
    const different = convertedInputFrom(
      '40.446, -79.982',
      submitHeroInput('40.446, -79.982')
    )
    const shrunk = convertedInputFrom(
      '31.1342, 29.9794',
      submitHeroInput('51.5, 120.5')
    )
    const focus = { index: 1, count: 1 }

    expect(
      nextReadingSelection({ result: ambiguous, selected: 1, focus }, different)
    ).toEqual({ result: different, selected: 0, focus: null })
    expect(
      nextReadingSelection({ result: ambiguous, selected: 1, focus }, shrunk)
    ).toEqual({ result: shrunk, selected: 0, focus: null })
  })
})
