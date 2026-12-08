import { describe, expect, it } from 'vitest'

import {
  locationRowContent,
  readingHeading,
  type ReadingCountry,
  type ReadingLocation
} from './readingLocation'

const egypt: ReadingCountry = { label: 'Egypt', disputed: null }
const crimea: ReadingCountry = {
  label: 'Ukraine',
  disputed: { name: 'Crimea', claim: 'Occupied by Russia since 2014' }
}
const sea: ReadingCountry = { label: 'Mediterranean Sea', disputed: null }
const giza: ReadingLocation = {
  status: 'found',
  place: { label: 'Giza, Egypt' }
}

const copy = (value: string, rest = {}) => ({
  kind: 'copy',
  value,
  muted: false,
  note: null,
  disputed: null,
  upsell: false,
  ...rest
})

describe('locationRowContent', () => {
  it('shows the place when Pro finds one', () => {
    expect(locationRowContent(giza, egypt, { upsell: false })).toEqual(
      copy('Giza, Egypt')
    )
  })

  it('keeps the Disputed badge on a found place', () => {
    expect(
      locationRowContent(
        { status: 'found', place: { label: 'Simferopol' } },
        crimea,
        { upsell: false }
      )
    ).toEqual(copy('Simferopol', { disputed: crimea.disputed }))
  })

  it('shows the country, muted, while the place loads', () => {
    expect(
      locationRowContent({ status: 'loading' }, egypt, { upsell: false })
    ).toEqual(copy('Egypt', { muted: true }))
  })

  it('falls back to the sea when Pro finds no place', () => {
    expect(
      locationRowContent({ status: 'none' }, sea, { upsell: false })
    ).toEqual(copy('Mediterranean Sea'))
  })

  it.each([
    [
      { status: 'limit', resetsAt: '2027-01-01T00:00:00.000Z' } as const,
      'Location limit reached, resets 1 Jan'
    ],
    [{ status: 'unavailable' } as const, 'Location unavailable']
  ])('shows the country with a note when %o', (location, note) => {
    expect(locationRowContent(location, egypt, { upsell: false })).toEqual(
      copy('Egypt', { note })
    )
  })

  it('shows only the country, with the Pro badge, without Pro', () => {
    expect(locationRowContent(undefined, egypt, { upsell: true })).toEqual(
      copy('Egypt', { upsell: true })
    )
  })

  it('shows only the country, with no badge, for Pro set to Country', () => {
    expect(locationRowContent(undefined, crimea, { upsell: false })).toEqual(
      copy('Ukraine', { disputed: crimea.disputed })
    )
  })

  it('says it is looking up while the country module loads', () => {
    expect(locationRowContent(undefined, 'loading', { upsell: true })).toEqual({
      kind: 'note',
      note: 'Looking up…'
    })
  })

  it('falls back to the place note when there is no country yet', () => {
    expect(
      locationRowContent({ status: 'none' }, 'loading', { upsell: false })
    ).toEqual({ kind: 'note', note: 'No named place' })
  })

  it('leaves the row out with nothing to show', () => {
    expect(locationRowContent(undefined, undefined, { upsell: true })).toBe(
      null
    )
  })
})

describe('readingHeading', () => {
  const reading = { named: false, place: 'Reading A' }

  it('keeps a demo point’s own name', () => {
    expect(
      readingHeading({ named: true, place: 'Great Pyramid' }, giza, egypt)
    ).toBe('Great Pyramid')
  })

  it('names the place first, then the country, then the letter', () => {
    expect(readingHeading(reading, giza, egypt)).toBe('Giza, Egypt')
    expect(readingHeading(reading, { status: 'none' }, sea)).toBe(
      'Mediterranean Sea'
    )
    expect(readingHeading(reading, undefined, 'loading')).toBe('Reading A')
  })
})
