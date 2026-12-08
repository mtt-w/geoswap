import { describe, expect, it } from 'vitest'

import { countryLabel } from './countryLabel'
import type { CountryRef } from './types'

const answer = (name: string, neighbours: CountryRef[] = []) => ({
  kind: 'country' as const,
  code: 'XX',
  name,
  neighbours,
  disputed: null
})

describe('countryLabel', () => {
  it('names the country', () => {
    expect(countryLabel(answer('Egypt'))).toBe('Egypt')
  })

  it('names a neighbour as an alternative', () => {
    expect(
      countryLabel(answer('United States', [{ code: 'MX', name: 'Mexico' }]))
    ).toBe('United States or Mexico')
  })

  it('names two neighbours', () => {
    expect(
      countryLabel(
        answer('Austria', [
          { code: 'DE', name: 'Germany' },
          { code: 'CH', name: 'Switzerland' }
        ])
      )
    ).toBe('Austria, Germany, or Switzerland')
  })

  it('names the water', () => {
    expect(countryLabel({ kind: 'water', name: 'Mediterranean Sea' })).toBe(
      'Mediterranean Sea'
    )
  })

  it('calls unnamed water the open sea', () => {
    expect(countryLabel({ kind: 'water', name: null })).toBe('Open sea')
  })
})
