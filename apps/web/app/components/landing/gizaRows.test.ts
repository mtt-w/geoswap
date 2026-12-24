import { buildGizaRows, gizaRows } from '@/components/landing/gizaRows'
import {
  heroConversionRows,
  readingsFor,
  submitHeroInput
} from '@geoswap/ui/converter'
import { parseUniversal } from 'geoswap'
import { describe, expect, it } from 'vitest'

describe('giza format rows', () => {
  it('lists all 16 notations with unique labels', () => {
    expect(gizaRows).toHaveLength(16)
    expect(new Set(gizaRows.map((row) => row.label)).size).toBe(16)
    expect(new Set(gizaRows.map((row) => row.abbr)).size).toBe(16)
  })

  it('uses the same order as the hero converter', () => {
    expect(gizaRows.map((row) => row.abbr)).toEqual(
      heroConversionRows(
        readingsFor(submitHeroInput('29.9794 N, 31.1342 E'))[0].output,
        'yx'
      ).map((row) => row.abbr)
    )
    expect(gizaRows.slice(0, 3).map((row) => row.abbr)).toEqual([
      'DD',
      'DDM',
      'DMS'
    ])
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
    expect(byAbbr.GEOREF.value).toBe('QHBQ08055876')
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
