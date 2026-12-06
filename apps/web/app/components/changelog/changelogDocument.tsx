import {
  BulletList,
  DocumentBlocks,
  DocumentLayout,
  DocumentSubsection
} from '@/components/document'
import { Text } from '@chakra-ui/react'
import {
  releaseChangeKinds,
  releaseChangeLabels,
  releaseNotes,
  type ReleaseNote
} from '@geoswap/core/releaseNotes'

export const changelogMeta = {
  title: 'Changelog | GeoSwap',
  description:
    'What changed in each release of the GeoSwap browser extension, newest first.'
}

// "2.0.0" becomes "v2-0-0", an anchor that starts with a letter.
export const releaseAnchor = (version: string) =>
  `v${version.replaceAll('.', '-')}`

const ReleaseChanges = ({ note }: { note: ReleaseNote }) => (
  <>
    <DocumentBlocks>
      <Text>{note.summary}</Text>
    </DocumentBlocks>
    {releaseChangeKinds.map((kind) => {
      const changes = note.changes[kind]
      if (!changes?.length) return null

      return (
        <DocumentSubsection key={kind} title={releaseChangeLabels[kind]}>
          <BulletList items={changes} />
        </DocumentSubsection>
      )
    })}
  </>
)

// Every extension release, newest first, in the legal pages' layout: the
// contents list runs by version, and each release is labelled with its
// version and date.
export const ChangelogDocument = ({
  notes = releaseNotes
}: {
  notes?: ReleaseNote[]
}) => {
  const latest = notes[0]

  return (
    <DocumentLayout
      eyebrow='GeoSwap / Changelog'
      facts={
        latest
          ? [
              { label: 'Latest Version', value: latest.version },
              {
                label: 'Released',
                value: <time dateTime={latest.date}>{latest.date}</time>
              }
            ]
          : []
      }
      sections={notes.map((note) => ({
        id: releaseAnchor(note.version),
        title: note.title,
        marker: note.version,
        label: (
          <>
            {note.version} / <time dateTime={note.date}>{note.date}</time>
          </>
        ),
        content: <ReleaseChanges note={note} />
      }))}
      subtitle='What changed in each release of the GeoSwap browser extension, newest first.'
      title='Changelog'
    />
  )
}
