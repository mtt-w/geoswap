import { describe, expect, it } from 'vitest'

import { hasTier, normalizeTier } from './entitlements.server'

describe('hasTier', () => {
  it('allows an exact tier match', () => {
    expect(hasTier('pro', 'pro')).toBe(true)
  })

  it('allows a higher tier through a lower gate', () => {
    expect(hasTier('team', 'pro')).toBe(true)
  })

  it('denies a lower tier at a higher gate', () => {
    expect(hasTier('free', 'pro')).toBe(false)
  })

  it('denies unknown, null, and undefined tiers', () => {
    expect(hasTier('enterprise', 'pro')).toBe(false)
    expect(hasTier(null, 'pro')).toBe(false)
    expect(hasTier(undefined, 'pro')).toBe(false)
    expect(hasTier('', 'pro')).toBe(false)
  })

  it('denies prototype keys rather than resolving them', () => {
    expect(hasTier('constructor', 'free')).toBe(false)
    expect(hasTier('toString', 'free')).toBe(false)
  })

  it('lets everyone through a free gate', () => {
    expect(hasTier('free', 'free')).toBe(true)
  })
})

describe('normalizeTier', () => {
  it('keeps known tiers and fails closed to free', () => {
    expect(normalizeTier('pro')).toBe('pro')
    expect(normalizeTier('team')).toBe('team')
    expect(normalizeTier('enterprise')).toBe('free')
    expect(normalizeTier(undefined)).toBe('free')
  })
})
