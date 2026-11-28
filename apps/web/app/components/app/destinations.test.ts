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
  it('lists the four signed-in destinations in order', () => {
    expect(appDestinations.map(({ to }) => to)).toEqual([
      '/convert',
      '/bulk',
      '/history',
      '/account'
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

  it('leaves Convert and Account untagged', () => {
    expect(destinationTag(byPath('/convert'), 'free')).toBeNull()
    expect(destinationTag(byPath('/account'), 'free')).toBeNull()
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
