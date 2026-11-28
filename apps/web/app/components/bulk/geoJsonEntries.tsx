import { useEffect, useRef } from 'react'
import type { BulkFeatureEntry, BulkOmittedErrorEntry } from '@/lib/bulk/types'
import { Code, Stack, Text } from '@chakra-ui/react'

import { OmittedErrorNotice } from './omittedErrorNotice'
import { entryNumbering } from './workbenchModel'

interface GeoJsonEntriesProps {
  /** Only the features to render: the sample, or one page of results. */
  entries: Array<BulkFeatureEntry | BulkOmittedErrorEntry>
  highlightedRow: number | null
}

// Each exported feature, formatted exactly as the GeoJSON download holds it.
export const GeoJsonEntries = ({
  entries,
  highlightedRow
}: GeoJsonEntriesProps) => {
  const highlightRef = useRef<HTMLPreElement>(null)
  const numbering = entryNumbering(entries)

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: 'center' })
  }, [highlightedRow, entries])

  return (
    <Stack gap={3} padding={3}>
      {entries.map((entry) =>
        entry.kind === 'feature' ? (
          <Stack key={`feature-${entry.rowIndex}`} gap={1}>
            <Text color='fg.muted' fontSize='xs'>
              Feature · {numbering.label.toLowerCase()}{' '}
              {numbering.numberOf(entry).toLocaleString('en-US')}
            </Text>
            <Code
              ref={entry.rowIndex === highlightedRow ? highlightRef : undefined}
              as='pre'
              display='block'
              overflowX='auto'
              padding={3}
              fontSize='xs'
              lineHeight='short'
              background={
                entry.rowIndex === highlightedRow ? 'blue.subtle' : 'bg.subtle'
              }
              borderWidth='1px'
              borderColor={
                entry.rowIndex === highlightedRow ? 'blue.muted' : 'border'
              }
              whiteSpace='pre'
              rounded='md'
              variant='plain'
            >
              {entry.json}
            </Code>
          </Stack>
        ) : (
          <OmittedErrorNotice
            key={`omitted-${entry.sourceIndex}-${entry.interpretation}`}
            padding={3}
            background='bg.subtle'
            borderWidth='1px'
            borderColor='border'
            borderStyle='dashed'
            rounded='md'
            entry={entry}
          />
        )
      )}
    </Stack>
  )
}
