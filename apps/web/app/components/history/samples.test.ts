import { describe, expect, it } from 'vitest'

import { groupHistory, historySamples } from './samples'

const summary = (filter: Parameters<typeof groupHistory>[1]) =>
  groupHistory(historySamples, filter).map(
    ({ day, samples }) => `${day}: ${samples.length}`
  )

describe('groupHistory', () => {
  it('groups every sample by day, in day order', () => {
    expect(summary('All')).toEqual([
      'Today: 3',
      'Yesterday: 2',
      'Earlier this week: 1'
    ])
  })

  it('keeps only the chosen source and drops emptied days', () => {
    expect(summary('Extension')).toEqual(['Today: 2', 'Yesterday: 1'])
    expect(summary('Web')).toEqual([
      'Today: 1',
      'Yesterday: 1',
      'Earlier this week: 1'
    ])
  })
})
