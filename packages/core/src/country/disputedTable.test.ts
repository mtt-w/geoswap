import { describe, expect, it } from 'vitest'

import { matchDisputedAreas } from './disputedTable'

const entries = [
  { ne: 'Crimea', claim: 'Occupied', country: 'UA' },
  { ne: 'Twin', note: 'first', claim: 'One' },
  { ne: 'Twin', note: 'second', claim: 'Two' }
]
const skipped = { Taiwan: 'Not disputed' }

describe('matchDisputedAreas', () => {
  it('pairs each area with its entry, telling same-named areas apart', () => {
    const matched = matchDisputedAreas(
      [
        { name: 'Twin', note: 'second' },
        { name: 'Taiwan', note: null },
        { name: 'Crimea', note: 'Admin. by Russia' },
        { name: 'Twin', note: 'first' }
      ],
      entries,
      skipped
    )
    expect(matched.map(({ index, entry }) => [index, entry.claim])).toEqual([
      [0, 'Two'],
      [2, 'Occupied'],
      [3, 'One']
    ])
  })

  it('refuses an area with no entry and no reason to leave it out', () => {
    expect(() =>
      matchDisputedAreas(
        [
          { name: 'Crimea', note: null },
          { name: 'Twin', note: 'first' },
          { name: 'Twin', note: 'second' },
          { name: 'Taiwan', note: null },
          { name: 'Somewhere new', note: 'Claimed by someone' }
        ],
        entries,
        skipped
      )
    ).toThrow('no entry for "Somewhere new"')
  })

  it('refuses an entry that matches no area', () => {
    expect(() =>
      matchDisputedAreas(
        [
          { name: 'Twin', note: 'first' },
          { name: 'Twin', note: 'second' },
          { name: 'Taiwan', note: null }
        ],
        entries,
        skipped
      )
    ).toThrow('no area for entry "Crimea"')
  })

  it('refuses a left-out area that matches nothing', () => {
    expect(() =>
      matchDisputedAreas(
        [
          { name: 'Crimea', note: null },
          { name: 'Twin', note: 'first' },
          { name: 'Twin', note: 'second' }
        ],
        entries,
        skipped
      )
    ).toThrow('no area for left-out "Taiwan"')
  })
})
