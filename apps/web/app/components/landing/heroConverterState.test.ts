import {
  defaultHeroSample,
  formatHintFor,
  heroSamples,
  readingsFor,
  readingsNote,
  submitHeroInput
} from '@/components/landing/heroConverterState'
import { buildConversionRows, parseWithFormatFallback } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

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

describe('readingsFor', () => {
  it('plots both orders of an ambiguous pair, latitude first as A', () => {
    const [a, b] = readingsFor(submitHeroInput(sample('Ambiguous')))

    expect(a).toMatchObject({
      letter: 'A',
      color: 'blue',
      order: 'Lat, Lng',
      coordinate: '31.1342, 29.9794',
      place: 'Alexandria, Egypt'
    })
    expect(b).toMatchObject({
      letter: 'B',
      color: 'lime',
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
    expect(readingsNote(submission)).toBe(
      "Couldn't read this as MGRS, so it was read as Decimal Degrees. Both orders are in range, so both readings are plotted. Pick the one you meant."
    )
  })

  it('passes the parser error message through', () => {
    const submission = submitHeroInput('hello')

    expect('error' in submission.parseResult).toBe(true)
    if (!('error' in submission.parseResult)) return
    expect(readingsNote(submission)).toBe(submission.parseResult.error.message)
  })
})
