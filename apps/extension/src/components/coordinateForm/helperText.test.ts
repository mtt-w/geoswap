import { describe, expect, it } from 'vitest'

import { getHelperTextKind } from './helperText'

describe('getHelperTextKind', () => {
  it('shows a UTM hint for UTM inputs', () => {
    expect(getHelperTextKind('UTM')).toBe('utm')
  })

  it('keeps separator hints for lat/lon formats', () => {
    expect(getHelperTextKind('DD')).toBe('separator')
    expect(getHelperTextKind('DDM')).toBe('separator')
    expect(getHelperTextKind('DMS')).toBe('separator')
  })

  it('does not show helper text for unknown formats', () => {
    expect(getHelperTextKind('Unknown')).toBeNull()
    expect(getHelperTextKind(null)).toBeNull()
  })
})
