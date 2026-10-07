import { describe, expect, it } from 'vitest'

import { routeErrorMessage } from './routeError'

describe('routeErrorMessage', () => {
  it('returns text response data directly', () => {
    expect(routeErrorMessage('Not found', 'Fallback')).toBe('Not found')
  })

  it('extracts the shared API error message', () => {
    expect(
      routeErrorMessage(
        { error: { code: 'tier_required', message: 'Pro is required.' } },
        'Fallback'
      )
    ).toBe('Pro is required.')
  })

  it('falls back for non-renderable and malformed values', () => {
    expect(routeErrorMessage({ error: {} }, 'Fallback')).toBe('Fallback')
    expect(routeErrorMessage({ unexpected: true }, 'Fallback')).toBe('Fallback')
    expect(routeErrorMessage(null, 'Fallback')).toBe('Fallback')
  })
})
