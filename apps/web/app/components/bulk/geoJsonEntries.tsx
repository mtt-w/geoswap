import { useEffect, useRef } from 'react'
import type { BulkFeatureEntry, BulkOmittedErrorEntry } from '@/lib/bulk/types'
import { Code, Flex, Stack, Text } from '@chakra-ui/react'

import { OmittedErrorNotice } from './omittedErrorNotice'
import { RecordLinks, type RecordLinkTargets } from './recordLinks'
import { entryNumbering } from './workbenchModel'

interface GeoJsonEntriesProps {
  /** Only the features to render: the sample, or one page of results. */
  entries: Array<BulkFeatureEntry | BulkOmittedErrorEntry>
  highlightedRow: number | null
  links: RecordLinkTargets
}

// Each exported feature, formatted exactly as the GeoJSON download holds it.
export const GeoJsonEntries = ({
  entries,
  highlightedRow,
  links
}: GeoJsonEntriesProps) => {
  const highlightRef = useRef<HTMLDivElement>(null)
  const numbering = entryNumbering(entries)

  useEffect(() => {
    // To the card's top, so its header shows: a card is often taller than
    // the pane, and centring it hid its start.
    highlightRef.current?.scrollIntoView({ block: 'start' })
  }, [highlightedRow, entries])

  return (
    <Stack gap={3}>
      {entries.map((entry) =>
        entry.kind === 'feature' ? (
          // One card: its header (title and links), then the feature. A
          // highlighted card shows only in its border.
          <Stack
            key={`feature-${entry.rowIndex}`}
            ref={entry.rowIndex === highlightedRow ? highlightRef : undefined}
            gap={0}
            // Clear of whatever sits over the scroll: the sticky top bar and
            // page header where the page scrolls, else the pane's padding.
            background='bg.subtle'
            borderWidth='1px'
            borderColor={
              entry.rowIndex === highlightedRow ? 'blue.solid' : 'border'
            }
            rounded='md'
            scrollMarginTop={{
              base: 'calc({sizes.12} + var(--page-header-height, 0px) + {spacing.4})',
              lg: 6
            }}
          >
            <Flex
              alignItems='center'
              justifyContent='space-between'
              gap={2}
              paddingStart={3}
              paddingEnd={1.5}
              borderBottom='1px solid {colors.border}'
              paddingY={1.5}
            >
              <Text color='fg.muted' fontSize='xs'>
                Feature · {numbering.label.toLowerCase()}{' '}
                {numbering.numberOf(entry).toLocaleString('en-US')}
              </Text>
              <RecordLinks compact links={links} rowIndex={entry.rowIndex} />
            </Flex>
            <Code
              as='pre'
              display='block'
              overflowX='auto'
              padding={3}
              fontSize='xs'
              lineHeight='short'
              background='transparent'
              whiteSpace='pre'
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
