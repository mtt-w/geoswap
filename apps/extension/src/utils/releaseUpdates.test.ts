import { readFileSync } from 'node:fs'
import { releaseNotes, type ReleaseNote } from '@geoswap/core/releaseNotes'
import { describe, expect, it, vi } from 'vitest'

import {
  changelogUrl,
  handleInstalled,
  isFeatureUpdate,
  isMajorUpdate,
  replayableVersions,
  whatsNewSince
} from './releaseUpdates'

const note = (version: string): ReleaseNote => ({
  version,
  date: '2026-12-05',
  title: `Release ${version}`,
  summary: 'Summary',
  changes: { new: ['A change'] }
})

const notes = ['2.1.0', '2.0.1', '2.0.0', '1.1.0', '1.0.3'].map(note)
const versionsOf = (list: ReleaseNote[]) => list.map((item) => item.version)

describe('isMajorUpdate', () => {
  it('is true only when the major number goes up', () => {
    expect(isMajorUpdate('1.1.0', '2.0.0')).toBe(true)
    expect(isMajorUpdate('1.0.3', '1.1.0')).toBe(false)
    expect(isMajorUpdate('2.0.0', '2.0.1')).toBe(false)
    expect(isMajorUpdate('2.0.0', '2.0.0')).toBe(false)
    expect(isMajorUpdate('2.0.0', '1.1.0')).toBe(false)
  })
})

describe('isFeatureUpdate', () => {
  it('is true for major and minor bumps', () => {
    expect(isFeatureUpdate('1.1.0', '2.0.0')).toBe(true)
    expect(isFeatureUpdate('1.0.3', '1.1.0')).toBe(true)
    expect(isFeatureUpdate('1.9.0', '1.10.0')).toBe(true)
  })

  it('is false for patch bumps, the same version and downgrades', () => {
    expect(isFeatureUpdate('2.0.0', '2.0.1')).toBe(false)
    expect(isFeatureUpdate('2.0.0', '2.0.0')).toBe(false)
    expect(isFeatureUpdate('2.1.0', '2.0.5')).toBe(false)
    expect(isFeatureUpdate('2.1.0', '1.5.0')).toBe(false)
  })

  it('is false when either version does not parse', () => {
    expect(isFeatureUpdate('', '2.0.0')).toBe(false)
    expect(isFeatureUpdate('1.1.0', 'next')).toBe(false)
  })
})

describe('whatsNewSince', () => {
  it('shows the releases after the last seen one on a major update', () => {
    expect(versionsOf(whatsNewSince('1.1.0', '2.0.0', notes))).toEqual([
      '2.0.0'
    ])
  })

  it('includes every skipped release, patches too, newest first', () => {
    expect(versionsOf(whatsNewSince('1.0.3', '2.1.0', notes))).toEqual([
      '2.1.0',
      '2.0.1',
      '2.0.0',
      '1.1.0'
    ])
  })

  it('leaves out notes for versions newer than the one installed', () => {
    expect(versionsOf(whatsNewSince('1.0.3', '2.0.1', notes))).toEqual([
      '2.0.1',
      '2.0.0',
      '1.1.0'
    ])
  })

  it('shows nothing after a patch release', () => {
    expect(whatsNewSince('2.0.0', '2.0.1', notes)).toEqual([])
  })

  it('shows nothing once the current version has been seen', () => {
    expect(whatsNewSince('2.1.0', '2.1.0', notes)).toEqual([])
  })

  it('shows nothing without a last seen version', () => {
    expect(whatsNewSince(null, '2.0.0', notes)).toEqual([])
  })
})

describe('replayableVersions', () => {
  it('lists the versions that bring the notes back, newest first', () => {
    expect(replayableVersions('2.1.0', notes)).toEqual([
      '2.0.1',
      '2.0.0',
      '1.1.0',
      '1.0.3'
    ])

    for (const version of replayableVersions('2.1.0', notes)) {
      expect(whatsNewSince(version, '2.1.0', notes)).not.toEqual([])
    }
  })

  it('leaves out patches of the current minor release', () => {
    expect(replayableVersions('2.0.1', notes)).toEqual(['1.1.0', '1.0.3'])
  })

  it('is empty when no earlier feature release exists', () => {
    expect(replayableVersions('1.0.3', notes)).toEqual([])
  })
})

const installedContext = (storedVersion: string | null) => {
  let lastSeen = storedVersion

  return {
    currentVersion: '2.0.0',
    lastSeenVersion: {
      getValue: vi.fn(async () => lastSeen),
      setValue: vi.fn(async (version: string) => {
        lastSeen = version
      })
    },
    openTab: vi.fn(async () => undefined),
    lastSeen: () => lastSeen
  }
}

describe('handleInstalled', () => {
  it('marks a fresh install as seen and opens no tab', async () => {
    const context = installedContext(null)

    await handleInstalled({ reason: 'install' }, context)

    expect(context.lastSeen()).toBe('2.0.0')
    expect(whatsNewSince(context.lastSeen(), '2.0.0', notes)).toEqual([])
    expect(context.openTab).not.toHaveBeenCalled()
  })

  it('records the previous version for an update from 1.x and opens the changelog', async () => {
    const context = installedContext(null)

    await handleInstalled(
      { reason: 'update', previousVersion: '1.0.3' },
      context
    )

    expect(context.lastSeen()).toBe('1.0.3')
    expect(context.openTab).toHaveBeenCalledOnce()
    expect(context.openTab).toHaveBeenCalledWith(changelogUrl)
    expect(
      versionsOf(whatsNewSince(context.lastSeen(), '2.0.0', notes))
    ).toEqual(['2.0.0', '1.1.0'])
  })

  it('keeps a last seen version already stored', async () => {
    const context = installedContext('1.0.3')

    await handleInstalled(
      { reason: 'update', previousVersion: '1.1.0' },
      context
    )

    expect(context.lastSeenVersion.setValue).not.toHaveBeenCalled()
    expect(context.lastSeen()).toBe('1.0.3')
  })

  it('opens no tab for a minor update', async () => {
    const context = { ...installedContext('2.0.0'), currentVersion: '2.1.0' }

    await handleInstalled(
      { reason: 'update', previousVersion: '2.0.0' },
      context
    )

    expect(context.openTab).not.toHaveBeenCalled()
  })

  it('does nothing when the extension reloads at the same version', async () => {
    const context = installedContext('2.0.0')

    await handleInstalled(
      { reason: 'update', previousVersion: '2.0.0' },
      context
    )

    expect(context.lastSeenVersion.setValue).not.toHaveBeenCalled()
    expect(context.openTab).not.toHaveBeenCalled()
  })

  it('ignores browser updates and shared module installs', async () => {
    for (const reason of [
      'browser_update',
      'chrome_update',
      'shared_module_update'
    ]) {
      const context = installedContext(null)

      await handleInstalled({ reason, previousVersion: '1.0.3' }, context)

      expect(context.lastSeenVersion.setValue).not.toHaveBeenCalled()
      expect(context.openTab).not.toHaveBeenCalled()
    }
  })
})

describe('release notes for this build', () => {
  // Patch releases may go without notes; major and minor ones may not.
  it('has notes for the extension version’s major and minor release', () => {
    const { version } = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
    ) as { version: string }

    expect(isFeatureUpdate(releaseNotes[0]!.version, version)).toBe(false)
  })
})
