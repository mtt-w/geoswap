import { buildGizaRows, gizaRows } from '@/components/landing/gizaRows'
import { parseUniversal } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

describe('giza format rows', () => {
  it('lists all 16 notations with unique labels', () => {
    expect(gizaRows).toHaveLength(16)
    expect(new Set(gizaRows.map((row) => row.label)).size).toBe(16)
    expect(new Set(gizaRows.map((row) => row.abbr)).size).toBe(16)
  })

  it('has a non-empty value for every row', () => {
    for (const row of gizaRows) {
      expect(row.value.trim()).not.toBe('')
    }
  })

  it('is generated from core output for the Great Pyramid', () => {
    const byAbbr = Object.fromEntries(buildGizaRows().map((r) => [r.abbr, r]))
    expect(byAbbr.DD.value).toBe('29.9794, 31.1342')
    expect(byAbbr.MGRS.value).toBe('36R UU 19994 17967')
  })

  it('keeps the compact GeoJSON value valid and in longitude-first order', () => {
    const row = gizaRows.find(({ abbr }) => abbr === 'JSON')
    expect(JSON.parse(row?.value ?? '')).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9794]
    })
    expect(parseUniversal(row?.value ?? '')).toMatchObject({
      detectedFormat: 'GeoJSON'
    })
  })
})
