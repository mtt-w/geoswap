import { describe, expect, it } from 'vitest'

import {
  compareReleaseVersions,
  parseReleaseVersion,
  releaseChangeKinds,
  releaseNotes
} from './releaseNotes'

describe('parseReleaseVersion', () => {
  it('reads one to four numbers, padding the rest with 0', () => {
    expect(parseReleaseVersion('2')).toEqual([2, 0, 0, 0])
    expect(parseReleaseVersion('1.1.0')).toEqual([1, 1, 0, 0])
    expect(parseReleaseVersion('1.10.3.7')).toEqual([1, 10, 3, 7])
  })

  it('rejects anything a manifest version cannot be', () => {
    for (const version of ['', 'v1.0.0', '1.0.0-beta', '1..0', '1.0.0.0.0']) {
      expect(parseReleaseVersion(version)).toBeNull()
    }
  })
})

describe('compareReleaseVersions', () => {
  it('compares each part as a number', () => {
    expect(compareReleaseVersions('1.10.0', '1.9.0')).toBeGreaterThan(0)
    expect(compareReleaseVersions('1.0.3', '2.0.0')).toBeLessThan(0)
    expect(compareReleaseVersions('2.0.0', '2.0.1')).toBeLessThan(0)
  })

  it('treats missing parts as 0', () => {
    expect(compareReleaseVersions('2', '2.0.0')).toBe(0)
  })
})

describe('releaseNotes', () => {
  it('lists unique, valid versions from newest to oldest', () => {
    const versions = releaseNotes.map((note) => note.version)

    expect(new Set(versions).size).toBe(versions.length)
    for (const version of versions) {
      expect(parseReleaseVersion(version)).not.toBeNull()
    }
    for (let index = 1; index < versions.length; index++) {
      expect(
        compareReleaseVersions(versions[index - 1]!, versions[index]!)
      ).toBeGreaterThan(0)
    }
  })

  it('dates each release with an ISO date, never earlier than the one before', () => {
    for (const note of releaseNotes) {
      expect(note.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    for (let index = 1; index < releaseNotes.length; index++) {
      expect(releaseNotes[index - 1]!.date >= releaseNotes[index]!.date).toBe(
        true
      )
    }
  })

  it('gives every release a title, a summary and at least one change', () => {
    for (const note of releaseNotes) {
      expect(note.title).not.toBe('')
      expect(note.summary).not.toBe('')

      const changes = releaseChangeKinds.flatMap(
        (kind) => note.changes[kind] ?? []
      )
      expect(changes.length).toBeGreaterThan(0)
      for (const change of changes) expect(change).not.toBe('')
    }
  })
})
