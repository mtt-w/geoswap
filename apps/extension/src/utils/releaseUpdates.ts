import {
  compareReleaseVersions,
  parseReleaseVersion,
  releaseNotes,
  type ReleaseNote
} from '@geoswap/core/releaseNotes'

export const changelogUrl = 'https://geoswap.io/changelog'

// Whether `to` has a newer major number than `from`.
export const isMajorUpdate = (from: string, to: string) => {
  const previous = parseReleaseVersion(from)
  const next = parseReleaseVersion(to)
  if (!previous || !next) return false

  return (next[0] ?? 0) > (previous[0] ?? 0)
}

// Whether `to` has a newer major or minor number than `from`. Patch releases
// aren't feature updates, so they show no release notes.
export const isFeatureUpdate = (from: string, to: string) => {
  const previous = parseReleaseVersion(from)
  const next = parseReleaseVersion(to)
  if (!previous || !next) return false

  return (
    isMajorUpdate(from, to) ||
    (next[0] === previous[0] && (next[1] ?? 0) > (previous[1] ?? 0))
  )
}

// The release notes to show when the popup opens. None until the extension
// moves to a newer major or minor version than the user last saw notes for;
// then every release after that one, up to the installed version, so a user
// who skipped a version still sees it. No last-seen version shows nothing:
// the background script sets one on install and update.
export const whatsNewSince = (
  lastSeenVersion: string | null,
  currentVersion: string,
  notes: ReleaseNote[] = releaseNotes
): ReleaseNote[] => {
  if (!lastSeenVersion || !isFeatureUpdate(lastSeenVersion, currentVersion)) {
    return []
  }

  return notes.filter(
    (note) =>
      compareReleaseVersions(note.version, lastSeenVersion) > 0 &&
      compareReleaseVersions(note.version, currentVersion) <= 0
  )
}

// For the debug drawer: the released versions that, set as the last seen
// one, make the popup show release notes again. Newest first.
export const replayableVersions = (
  currentVersion: string,
  notes: ReleaseNote[] = releaseNotes
) =>
  notes
    .map((note) => note.version)
    .filter((version) => isFeatureUpdate(version, currentVersion))

type InstalledDetails = {
  reason: string
  previousVersion?: string
}

type InstalledContext = {
  currentVersion: string
  lastSeenVersion: {
    getValue: () => Promise<string | null>
    setValue: (version: string) => Promise<void>
  }
  openTab: (url: string) => Promise<unknown>
}

// runtime.onInstalled. A fresh install starts with nothing to catch up on.
// An update from a version without a last-seen version (anything before
// 2.0.0) records the one it came from, so the popup shows what changed since.
// A major update also opens the changelog.
export const handleInstalled = async (
  { reason, previousVersion }: InstalledDetails,
  { currentVersion, lastSeenVersion, openTab }: InstalledContext
) => {
  if (reason === 'install') {
    await lastSeenVersion.setValue(currentVersion)
    return
  }

  if (reason !== 'update' || !previousVersion) return

  if (!(await lastSeenVersion.getValue())) {
    await lastSeenVersion.setValue(previousVersion)
  }

  if (isMajorUpdate(previousVersion, currentVersion)) {
    await openTab(changelogUrl)
  }
}
