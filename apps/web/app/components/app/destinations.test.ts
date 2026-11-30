import { describe, expect, it } from 'vitest'

import {
  appDestinations,
  destinationTag,
  destinationTooltip
} from './destinations'

const byPath = (to: string) => {
  const destination = appDestinations.find((item) => item.to === to)
  if (!destination) throw new Error(`Missing destination ${to}`)
  return destination
}

describe('app destinations', () => {
  // Account lives in the account menu, so the sidebar doesn't repeat it.
  it('lists the three signed-in tools in order', () => {
    expect(appDestinations.map(({ to }) => to)).toEqual([
      '/convert',
      '/bulk',
      '/history'
    ])
  })

  it('tags Bulk as Pro only for Free users', () => {
    expect(destinationTag(byPath('/bulk'), 'free')).toBe('pro')
    expect(destinationTag(byPath('/bulk'), 'pro')).toBeNull()
    expect(destinationTag(byPath('/bulk'), 'team')).toBeNull()
  })

  it('skips the Pro tag when the user is unknown', () => {
    expect(destinationTag(byPath('/bulk'))).toBeNull()
  })

  it('always marks History as coming soon', () => {
    expect(destinationTag(byPath('/history'), 'pro')).toBe('comingSoon')
    expect(destinationTag(byPath('/history'))).toBe('comingSoon')
  })

  it('leaves Convert untagged', () => {
    expect(destinationTag(byPath('/convert'), 'free')).toBeNull()
  })
})

describe('destination groups', () => {
  it('groups the destinations under the sidebar sections in order', () => {
    expect(
      appDestinations.map(({ group, label }) => `${group}: ${label}`)
    ).toEqual(['Tools: Convert', 'Tools: Bulk conversion', 'Library: History'])
  })
})

describe('destinationTooltip', () => {
  it('appends the tag shown in the expanded sidebar', () => {
    expect(destinationTooltip(byPath('/history'), 'pro')).toBe(
      'History · Coming soon'
    )
    expect(destinationTooltip(byPath('/bulk'), 'free')).toBe(
      'Bulk conversion · Pro'
    )
  })

  it('is just the label when there is no tag', () => {
    expect(destinationTooltip(byPath('/bulk'), 'pro')).toBe('Bulk conversion')
    expect(destinationTooltip(byPath('/convert'))).toBe('Convert')
  })
})
