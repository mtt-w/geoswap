import { parseUniversal } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

import {
  ambiguityExample,
  bentoFeatures,
  demoPresets,
  formatExamples,
  geoJsonFeatureExample,
  liveFeed,
  philly,
  pricingTiers,
  southernOcean,
  trustItems,
  useCases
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
    expect(ambiguous?.primary).toBe(southernOcean)
    expect(ambiguous?.alternate).toBe(philly)
  })

  it('keeps the submitted coordinate unchanged across ambiguity readings', () => {
    expect(ambiguityExample.readings).toEqual([
      expect.objectContaining({
        axis: 'xy',
        color: 'blue',
        point: philly
      }),
      expect.objectContaining({
        axis: 'yx',
        color: 'lime',
        point: southernOcean
      })
    ])

    for (const reading of ambiguityExample.readings) {
      expect(ambiguityExample.input).toBe('-75.1652, 39.9526')
      expect(reading.place).toMatch(/first value as (longitude|latitude)/)
    }
  })

  it('exposes unique conversion rows per point', () => {
    for (const point of [philly, southernOcean]) {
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
    expect(geojson?.value).toBe('[-75.1652, 39.9526]')
    expect(geojson?.inputValue).toBe(geoJsonFeatureExample)
    expect(JSON.parse(geoJsonFeatureExample)).toEqual({
      geometry: {
        coordinates: [-75.1651875, 39.952562500000006],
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
    expect(paidTiers.map((tier) => tier.name)).toEqual(['Pro', 'Team'])
    expect(
      paidTiers.every(
        (tier) =>
          tier.availability === 'comingSoon' &&
          tier.price === 'Coming soon' &&
          tier.cta === 'Coming soon'
      )
    ).toBe(true)
  })

  it('keeps the live feed inside valid coordinate ranges', () => {
    for (const item of liveFeed) {
      expect(inRange(item.lat, item.lng)).toBe(true)
    }
  })

  it('has six use cases and four trust items', () => {
    expect(useCases).toHaveLength(6)
    expect(trustItems).toHaveLength(4)
  })

  it('describes supported formats without claiming every system', () => {
    const copy = [
      ...bentoFeatures.map(
        ({ title, description }) => `${title} ${description}`
      ),
      ...trustItems.map(({ title, description }) => `${title} ${description}`)
    ].join(' ')

    expect(copy).not.toMatch(/every (output|format|notation|system)/i)
  })
})
