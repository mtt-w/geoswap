// The browser extension's release notes, newest first. The extension shows
// the ones a user hasn't seen after an update ("What's new"), and the web
// app's /changelog lists them all, so both read this one list.
//
// Add an entry before a major or minor release; the extension's tests check
// for one. Write for users: what they can now do, and big redesigns, kept
// short. Leave out internals such as shared code, library upgrades and store
// listing edits; a release with nothing a user would notice needs no entry.

export type ReleaseChangeKind = 'new' | 'improved' | 'fixed'

export type ReleaseNote = {
  // The extension version, as in its manifest: major.minor.patch.
  version: string
  // ISO date (YYYY-MM-DD) the version reached the stores.
  date: string
  title: string
  summary: string
  changes: Partial<Record<ReleaseChangeKind, string[]>>
}

// The order the change groups are listed in, and their headings.
export const releaseChangeKinds: ReleaseChangeKind[] = [
  'new',
  'improved',
  'fixed'
]

export const releaseChangeLabels: Record<ReleaseChangeKind, string> = {
  new: 'New',
  improved: 'Improved',
  fixed: 'Fixed'
}

export const releaseNotes: ReleaseNote[] = [
  {
    version: '2.0.0',
    date: '2026-12-05',
    title: 'A redesigned GeoSwap',
    summary:
      'A new look: type a coordinate at the top, and see every way to read it on one map, with its conversions beside it.',
    changes: {
      new: [
        'Coordinates near the poles: UPS and polar MGRS work north of 84°N and south of 80°S.',
        'Each reading shows its country, or the sea or ocean it’s in.',
        'Examples to try with one click.',
        'Pick a point on the map to convert it.',
        'Show each reading in national grids, state plane and other projections, chosen in Settings.',
        'What’s new after each update.'
      ],
      fixed: [
        'DMS and DDM no longer show 60 minutes or seconds after rounding.'
      ]
    }
  },
  {
    version: '1.1.0',
    date: '2026-12-03',
    title: 'Labeled coordinates',
    summary: 'Paste coordinates with labels, like lat: 40.446, lng: -79.982.',
    changes: {
      new: [
        'Labeled coordinates, including JSON and lat=…&lon=… links. The labels set the order, so there’s only one reading.'
      ],
      fixed: [
        'Longitude 180° converts to UTM, MGRS and USNG.',
        'UTM, MGRS and USNG with an altitude show a clear error instead of a wrong location.'
      ]
    }
  },
  {
    version: '1.0.3',
    date: '2026-07-20',
    title: 'Keeps your last result',
    summary: 'Your last conversion still shows after an update.',
    changes: {
      fixed: ['Results saved by an earlier version no longer break the popup.']
    }
  },
  {
    version: '1.0.0',
    date: '2026-07-19',
    title: 'First release',
    summary: 'Paste a coordinate in almost any format and see where it lands.',
    changes: {
      new: [
        '16 coordinate formats, from decimal degrees and DMS to MGRS, Plus Codes and Geohash.',
        'Both readings on a map when latitude and longitude could be swapped.',
        'Conversions to every other format, ready to copy.'
      ]
    }
  }
]

// A manifest version's numbers. Browsers allow one to four dot-separated
// integers; missing parts count as 0. Null for anything else.
export const parseReleaseVersion = (version: string): number[] | null => {
  if (!/^\d+(\.\d+){0,3}$/.test(version)) return null

  const parts = version.split('.').map(Number)
  while (parts.length < 4) parts.push(0)
  return parts
}

// Negative when a is older than b, positive when newer, 0 when equal.
// Versions that don't parse sort as 0.0.0.0.
export const compareReleaseVersions = (a: string, b: string) => {
  const left = parseReleaseVersion(a) ?? [0, 0, 0, 0]
  const right = parseReleaseVersion(b) ?? [0, 0, 0, 0]

  for (let index = 0; index < 4; index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0)
    if (difference !== 0) return difference
  }

  return 0
}
