import { shouldConvert } from '@/components/app/quickConvert'
import { describe, expect, it } from 'vitest'

describe('shouldConvert', () => {
  it('converts a new input', () => {
    expect(shouldConvert('31.1342, 29.9794', '')).toBe(true)
    expect(shouldConvert('31.1342, 29.9794', '40.446, -79.982')).toBe(true)
  })

  it('skips an empty input', () => {
    expect(shouldConvert('   ', '')).toBe(false)
  })

  it('skips the input already converted, whitespace aside', () => {
    expect(shouldConvert('31.1342, 29.9794', '31.1342, 29.9794')).toBe(false)
    expect(shouldConvert(' 31.1342, 29.9794  ', '31.1342, 29.9794')).toBe(false)
  })
})
