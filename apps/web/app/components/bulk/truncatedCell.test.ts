import { describe, expect, it } from 'vitest'

import { truncatedText } from './truncatedCell'

describe('truncatedText', () => {
  it('gives the full value of a cell its ellipsis cuts off', () => {
    expect(
      truncatedText({
        clientWidth: 288,
        scrollWidth: 412,
        textContent: 'Both numeric values are valid latitudes'
      })
    ).toBe('Both numeric values are valid latitudes')
  })

  it('gives nothing for a cell that shows all of its value', () => {
    expect(
      truncatedText({ clientWidth: 120, scrollWidth: 120, textContent: 'ok' })
    ).toBeNull()
    expect(
      truncatedText({ clientWidth: 0, scrollWidth: 10, textContent: '' })
    ).toBeNull()
  })
})
