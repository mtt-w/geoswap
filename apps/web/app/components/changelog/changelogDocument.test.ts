import { releaseNotes } from '@geoswap/core/releaseNotes'
import { describe, expect, it } from 'vitest'

import { releaseAnchor } from './changelogDocument'

describe('changelog anchors', () => {
  it('turns a version into an anchor that starts with a letter', () => {
    expect(releaseAnchor('2.0.0')).toBe('v2-0-0')
    expect(releaseAnchor('1.10.3')).toBe('v1-10-3')
  })

  it('gives every release a unique, URL-safe anchor', () => {
    const anchors = releaseNotes.map((note) => releaseAnchor(note.version))

    expect(new Set(anchors).size).toBe(anchors.length)
    for (const anchor of anchors) expect(anchor).toMatch(/^v[0-9-]+$/)
  })
})
