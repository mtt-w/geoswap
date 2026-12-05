import { describe, expect, it } from 'vitest'

import { legalOperator } from './operator'
import { privacyPolicy } from './privacyPolicy'
import type { LegalBlock, LegalRichText } from './types'

const anchors = privacyPolicy.sections.flatMap((section) => [
  section.id,
  ...(section.subsections ?? []).map((subsection) => subsection.id)
])

const allBlocks = privacyPolicy.sections.flatMap((section) => [
  ...section.blocks,
  ...(section.subsections ?? []).flatMap((subsection) => subsection.blocks)
])

const richTexts = (block: LegalBlock): LegalRichText[] => {
  if (block.type === 'paragraph') return [block.text]
  if (block.type === 'list') return block.items
  return []
}

const plainText = (text: LegalRichText) =>
  (Array.isArray(text) ? text : [text])
    .map((part) =>
      typeof part === 'string'
        ? part
        : 'strong' in part
          ? part.strong
          : part.text
    )
    .join('')

describe('privacy policy content', () => {
  it('gives every section and subsection a unique, URL-safe anchor', () => {
    expect(new Set(anchors).size).toBe(anchors.length)
    for (const anchor of anchors) expect(anchor).toMatch(/^[a-z0-9-]+$/)
  })

  it('has at most 99 sections, so the two-digit numbers hold', () => {
    expect(privacyPolicy.sections.length).toBeLessThan(100)
  })

  it('uses ISO dates, updated no earlier than effective', () => {
    expect(privacyPolicy.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(privacyPolicy.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(privacyPolicy.lastUpdated >= privacyPolicy.effectiveDate).toBe(true)
  })

  it('links every service provider to an https privacy policy', () => {
    const services = allBlocks.flatMap((block) =>
      block.type === 'services' ? block.services : []
    )

    expect(services.length).toBeGreaterThan(0)
    for (const service of services) {
      expect(service.privacyUrl).toMatch(/^https:\/\//)
      expect(service.entity).not.toBe('')
    }
  })

  it('names the services GeoSwap’s code calls', () => {
    const names = allBlocks.flatMap((block) =>
      block.type === 'services' ? block.services.map((s) => s.name) : []
    )

    // Hosting, database, Google sign-in, reverse geocoding and map tiles.
    expect(names).toEqual(
      expect.arrayContaining([
        'Cloudflare',
        'PlanetScale',
        'Google',
        'BigDataCloud',
        'OpenFreeMap'
      ])
    )
  })

  it('takes the contact address and minimum age from the operator', () => {
    const text = allBlocks.flatMap(richTexts).map(plainText).join(' ')

    expect(text).toContain(legalOperator.privacyEmail)
    expect(text).toContain(`at least ${legalOperator.minimumAge}`)
  })
})

describe('privacy policy route', () => {
  it('is public, outside the signed-in layout', async () => {
    const { default: config } = await import('../../routes')
    const topLevel = config.map((route) => route.path)

    expect(topLevel).toContain('/privacy-policy')
  })
})
