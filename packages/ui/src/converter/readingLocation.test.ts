import { describe, expect, it } from 'vitest'

import {
  locationRowContent,
  readingHeading,
  type ReadingCountry
} from './readingLocation'

const egypt: ReadingCountry = { label: 'Egypt', disputed: null }
const crimea: ReadingCountry = {
  label: 'Ukraine',
  disputed: { name: 'Crimea', claim: 'Occupied by Russia since 2014' }
}
const sea: ReadingCountry = { label: 'Mediterranean Sea', disputed: null }

describe('locationRowContent', () => {
  it('shows the country when available', () => {
    expect(locationRowContent(egypt)).toEqual({
      kind: 'copy',
      value: 'Egypt',
      disputed: null
    })
  })

  it('shows a sea or ocean when offline lookup returns one', () => {
    expect(locationRowContent(sea)).toEqual({
      kind: 'copy',
      value: 'Mediterranean Sea',
      disputed: null
    })
  })

  it('keeps the Disputed badge on a disputed area', () => {
    expect(locationRowContent(crimea)).toEqual({
      kind: 'copy',
      value: 'Ukraine',
      disputed: crimea.disputed
    })
  })

  it('says it is looking up while the country module loads', () => {
    expect(locationRowContent('loading')).toEqual({
      kind: 'note',
      note: 'Looking up…'
    })
  })

  it('leaves the row out when nothing is available', () => {
    expect(locationRowContent(undefined)).toBe(null)
  })
})

describe('readingHeading', () => {
  const reading = { named: false, place: 'Reading A' }

  it('keeps a demo point’s own name', () => {
    expect(readingHeading({ named: true, place: 'Great Pyramid' }, egypt)).toBe(
      'Great Pyramid'
    )
  })

  it('names the country or sea when available, then falls back to the letter', () => {
    expect(readingHeading(reading, egypt)).toBe('Egypt')
    expect(readingHeading(reading, sea)).toBe('Mediterranean Sea')
    expect(readingHeading(reading, 'loading')).toBe('Reading A')
    expect(readingHeading(reading, undefined)).toBe('Reading A')
  })
})
