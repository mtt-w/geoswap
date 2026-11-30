import { describe, expect, it } from 'vitest'

import { enterFormatDrag, startFormatDrag } from './formatDrag'

describe('format drag selection', () => {
  it('sets crossed rows to the opposite of the pressed row', () => {
    expect(startFormatDrag('DD', true).checked).toBe(false)
    expect(startFormatDrag('DD', false).checked).toBe(true)
  })

  it('leaves the pressed row to its click until the drag moves on', () => {
    const drag = startFormatDrag('DD', false)

    expect(enterFormatDrag(drag, 'DD')).toEqual({ drag, formats: [] })
  })

  it('sets the pressed row with the first row it crosses, then each next row', () => {
    const first = enterFormatDrag(startFormatDrag('DD', false), 'DDM')
    const second = enterFormatDrag(first.drag, 'DMS')

    expect(first.formats).toEqual(['DD', 'DDM'])
    expect(first.drag.moved).toBe(true)
    expect(second.formats).toEqual(['DMS'])
    // Back over the pressed row: it is set like any other.
    expect(enterFormatDrag(second.drag, 'DD').formats).toEqual(['DD'])
  })
})
