import { parseUniversal } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

import {
  alexandria,
  alsoUsedBy,
  ambiguityExample,
  demoPresets,
  formatExamples,
  geoJsonFeatureExample,
  geoswapUseCases,
  giza,
  liveFeed,
  pricingTiers,
  trustItems
} from './data'

const inRange = (lat: number, lng: number) =>
  lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180

describe('landing demo presets', () => {
  it('has unique tab labels', () => {
    const tabs = demoPresets.map((p) => p.tab)
    expect(new Set(tabs).size).toBe(tabs.length)
  })

  it('keeps every demo point inside valid coordinate ranges', () => {
    for (const preset of demoPresets) {
      expect(inRange(preset.primary.lat, preset.primary.lng)).toBe(true)
      if (preset.alternate) {
        expect(inRange(preset.alternate.lat, preset.alternate.lng)).toBe(true)
      }
    }
  })

  it('provides an alternate reading exactly when ambiguous', () => {
    for (const preset of demoPresets) {
      expect(Boolean(preset.alternate)).toBe(preset.ambiguous)
    }
  })

  it('shows the flipped ordering as the ambiguity showcase', () => {
    const ambiguous = demoPresets.find((p) => p.ambiguous)
    expect(ambiguous?.primary).toBe(alexandria)
    expect(ambiguous?.alternate).toBe(giza)
  })

  it('keeps the submitted coordinate unchanged across ambiguity readings', () => {
    expect(ambiguityExample.readings).toEqual([
      expect.objectContaining({
        axis: 'xy',
        color: 'blue',
        point: giza
      }),
      expect.objectContaining({
        axis: 'yx',
        color: 'lime',
        point: alexandria
      })
    ])

    for (const reading of ambiguityExample.readings) {
      expect(ambiguityExample.input).toBe('31.1342, 29.9794')
      expect(reading.place).toMatch(/first value as (longitude|latitude)/)
    }
  })

  it('exposes unique conversion rows per point', () => {
    for (const point of [giza, alexandria]) {
      const labels = point.rows.map((row) => row.label)
      expect(new Set(labels).size).toBe(labels.length)
    }
  })
})

describe('landing marketing content', () => {
  it('lists the format marquee examples once each', () => {
    const names = formatExamples.map((f) => f.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names.length).toBeGreaterThanOrEqual(13)
  })

  it('uses a full GeoJSON feature when filling the converter form', () => {
    const geojson = formatExamples.find((f) => f.name === 'GeoJSON')
    expect(geojson?.value).toBe('[31.1342, 29.9794]')
    expect(geojson?.inputValue).toBe(geoJsonFeatureExample)
    expect(JSON.parse(geoJsonFeatureExample)).toEqual({
      geometry: {
        coordinates: [31.1342, 29.9794],
        type: 'Point'
      },
      properties: { source: 'https://geoswap.io' },
      type: 'Feature'
    })

    const result = parseUniversal(geoJsonFeatureExample)
    expect('error' in result).toBe(false)
    if (!('error' in result) && !('interpretations' in result)) {
      expect(result.detectedFormat).toBe('GeoJSON')
    }
  })

  it('highlights exactly one pricing tier (Pro)', () => {
    const highlighted = pricingTiers.filter((tier) => tier.highlight)
    expect(highlighted).toHaveLength(1)
    expect(highlighted[0].name).toBe('Pro')
  })

  it('marks paid pricing tiers as coming soon', () => {
    const paidTiers = pricingTiers.filter((tier) => tier.name !== 'Free')
    expect(paidTiers.map((tier) => tier.name)).toEqual(['Pro'])
    expect(
      paidTiers.every(
        (tier) =>
          tier.availability === 'comingSoon' &&
          tier.price === 'Coming soon' &&
          tier.cta === 'Launching soon'
      )
    ).toBe(true)
  })

  it('keeps the live feed inside valid coordinate ranges', () => {
    const ids = new Set<string>()

    for (const item of liveFeed) {
      expect(inRange(item.lat, item.lng)).toBe(true)
      expect(item.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/)
      expect(item.format.trim()).not.toBe('')
      expect(item.coordinate.trim()).not.toBe('')
      expect(item.placeName.trim()).not.toBe('')
      ids.add(item.id)
    }

    expect(ids.size).toBe(liveFeed.length)
  })

  it('has eight use cases with unique names, and four trust items', () => {
    expect(geoswapUseCases).toHaveLength(8)
    expect(new Set(geoswapUseCases.map((u) => u.who)).size).toBe(8)
    expect(alsoUsedBy).toHaveLength(5)
    expect(trustItems).toHaveLength(4)
  })

  it('lists a coming-soon feature only until it ships', () => {
    for (const tier of pricingTiers) {
      for (const item of tier.comingSoon ?? []) {
        expect(tier.features).not.toContain(item)
      }
    }
  })

  it('keeps the Pro list aligned with the documented Pro features', () => {
    const pro = pricingTiers.find((tier) => tier.name === 'Pro')
    // A documented feature may be live or still coming soon.
    const copy = [...(pro?.features ?? []), ...(pro?.comingSoon ?? [])].join(
      ' '
    )
    for (const feature of [
      /reverse geocoding/i,
      /history/i,
      /bulk/i,
      /map location/i,
      /webpage/i,
      /projections/i,
      /api/i
    ]) {
      expect(copy).toMatch(feature)
    }
  })

  it('describes supported formats without claiming every system', () => {
    const copy = [
      ...trustItems.map(({ title, description }) => `${title} ${description}`)
    ].join(' ')

    expect(copy).not.toMatch(/every (output|format|notation|system)/i)
  })
})
