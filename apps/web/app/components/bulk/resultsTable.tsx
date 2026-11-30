import { useEffect, useMemo, useRef } from 'react'
import { AxisChip, FmtTag, surfaceColor } from '@/components/landing/primitives'
import type {
  BulkCsvRowEntry,
  BulkOmittedErrorEntry,
  Interpretation
} from '@/lib/bulk/types'
import { Table } from '@chakra-ui/react'
import {
  createColumnHelper,
  tableFeatures,
  useTable
} from '@tanstack/react-table'

import { OmittedErrorNotice } from './omittedErrorNotice'
import { trackColor } from './railSection'
import { RecordLinks, type RecordLinkTargets } from './recordLinks'
import { useTruncatedCellTooltip } from './truncatedCell'
import { entryNumbering, recordPairs, recordStripes } from './workbenchModel'

export type ResultsTableEntry = BulkCsvRowEntry | BulkOmittedErrorEntry

const features = tableFeatures({})
const helper = createColumnHelper<typeof features, ResultsTableEntry>()
const actionsColumnId = 'actions'

const interpretations: Interpretation[] = ['xy', 'yx', 'n/a']

const isInterpretation = (value: string): value is Interpretation =>
  (interpretations as string[]).includes(value)

interface ResultsTableProps {
  /** The export's CSV header row, in order. */
  columns: string[]
  /** Only the rows to render: the sample, or one page of full results. */
  entries: ResultsTableEntry[]
  highlightedRow: number | null
  /** Index of the generated interpretation column within `columns`. */
  interpretationIndex: number
  links: RecordLinkTargets
}

export const ResultsTable = ({
  columns,
  entries,
  highlightedRow,
  interpretationIndex,
  links
}: ResultsTableProps) => {
  const highlightRef = useRef<HTMLTableRowElement>(null)
  const numbering = useMemo(() => entryNumbering(entries), [entries])
  const stripes = useMemo(() => recordStripes(entries), [entries])
  const pairs = useMemo(() => recordPairs(entries), [entries])
  const columnDefs = useMemo(
    () =>
      helper.columns([
        helper.display({
          id: 'row',
          header: numbering.label,
          cell: ({ row }) =>
            row.original.kind === 'row'
              ? numbering.numberOf(row.original).toLocaleString('en-US')
              : ''
        }),
        ...columns.map((name, index) =>
          helper.accessor(
            (entry) => (entry.kind === 'row' ? (entry.cells[index] ?? '') : ''),
            {
              id: `column-${index}`,
              header: name,
              cell: ({ getValue }) => {
                const value = getValue()

                if (index !== interpretationIndex || !isInterpretation(value))
                  return value

                // The same axis chips as the converter and the map legend.
                return value === 'n/a' ? (
                  <FmtTag colorPalette='gray'>n/a</FmtTag>
                ) : (
                  <AxisChip kind={value} />
                )
              }
            }
          )
        ),
        // Links to the row in the other views, pinned to the right edge.
        helper.display({
          id: actionsColumnId,
          header: '',
          cell: ({ row }) =>
            row.original.kind === 'row' ? (
              <RecordLinks
                compact
                data-record-links=''
                links={links}
                rowIndex={row.original.rowIndex}
              />
            ) : null
        })
      ]),
    [columns, interpretationIndex, links, numbering]
  )
  const table = useTable({ features, columns: columnDefs, data: entries })
  // Cells cut off at 18rem show their full value on hover.
  const { bodyProps, tooltip } = useTruncatedCellTooltip()

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: 'center' })
  }, [highlightedRow, entries])

  return (
    // Transparent, so the panel shows between the stripes.
    <Table.Root
      background='transparent'
      // The first and last data columns line up with the pane's footer.
      // The actions column takes no width: it is pinned to the right edge,
      // and its links float over the row there.
      css={{
        '& :is(td, th):first-of-type': {
          paddingInlineStart: { base: 4, md: 6 }
        },
        '& :is(td, th):nth-last-of-type(2)': {
          paddingInlineEnd: { base: 4, md: 6 }
        },
        '& tr :is(td, th)[data-actions]': {
          position: 'sticky',
          right: 0,
          width: 0,
          padding: 0,
          background: 'inherit'
        }
      }}
      size='sm'
      stickyHeader
    >
      <Table.Header>
        {table.getHeaderGroups().map((group) => (
          <Table.Row key={group.id} background='bg.muted'>
            {group.headers.map((header) => (
              <Table.ColumnHeader
                key={header.id}
                data-actions={header.id === actionsColumnId || undefined}
                color='fg.muted'
                fontSize='xs'
                whiteSpace='nowrap'
              >
                <table.FlexRender header={header} />
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        ))}
      </Table.Header>
      {/* Cell styles live on the body, not on each of up to ~1,500 cells, so
            paging re-renders plain cells without per-cell style work. */}
      <Table.Body
        css={{
          '& td[data-value]': {
            maxWidth: '18rem',
            overflow: 'hidden',
            fontFamily: 'mono',
            fontSize: 'sm',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          },
          '& td[data-value]:first-of-type': { color: 'fg.muted' },
          // Records alternate bands; both readings of a record share one. A
          // highlighted row keeps its band and is outlined. Every row is
          // opaque, so the pinned links can take on its colour.
          '& tr': { background: surfaceColor },
          '& tr[data-striped]': { background: trackColor },
          // Row outlines are drawn by the cells, as inset shadows, so each
          // side can be on or off: --row-outline is the colour, and
          // --outline-top / --outline-bottom turn those edges on. The first
          // cell draws the left edge, the last data cell and the row's links
          // (over its right end) the right.
          '& tr[data-row-index] > td': {
            boxShadow:
              'inset 0 var(--outline-top, 0px) 0 var(--row-outline, transparent), inset 0 calc(var(--outline-bottom, 0px) * -1) 0 var(--row-outline, transparent)'
          },
          '& tr[data-row-index] > td:first-of-type': {
            boxShadow:
              'inset 0 var(--outline-top, 0px) 0 var(--row-outline, transparent), inset 0 calc(var(--outline-bottom, 0px) * -1) 0 var(--row-outline, transparent), inset 1px 0 0 var(--row-outline, transparent)'
          },
          '& tr[data-row-index] > td:nth-last-of-type(2)': {
            boxShadow:
              'inset 0 var(--outline-top, 0px) 0 var(--row-outline, transparent), inset 0 calc(var(--outline-bottom, 0px) * -1) 0 var(--row-outline, transparent), inset -1px 0 0 var(--row-outline, transparent)'
          },
          '& tr[data-highlighted]': {
            '--row-outline': 'colors.blue.solid',
            '--outline-top': '1px',
            '--outline-bottom': '1px'
          },
          '& tr[data-omitted]': { background: 'bg.subtle' },
          // A hovered row is outlined in its reading's colour (Y,X lime, X,Y
          // blue, no order a quiet grey), and so is the other reading of its
          // record beside it; a dashed grey line divides the pair.
          '& tr[data-row-index]': {
            '--row-accent': 'colors.border.emphasized'
          },
          '& tr[data-interpretation=yx]': {
            '--row-accent': 'colors.lime.solid'
          },
          '& tr[data-interpretation=xy]': {
            '--row-accent': 'colors.blue.solid'
          },
          '& tr[data-row-index]:hover': {
            '--row-outline': 'var(--row-accent)',
            '--outline-top': '1px',
            '--outline-bottom': '1px'
          },
          // The pair's upper row, while either is hovered: no bottom edge,
          // but the dashed divider.
          '& tr[data-row-index][data-pair=first]:is(:hover, :has(+ tr[data-pair=second]:hover))':
            {
              '--row-outline': 'var(--row-accent)',
              '--outline-top': '1px',
              '--outline-bottom': '0px',
              '& > td': {
                borderBottomStyle: 'dashed',
                borderBottomColor: 'border.emphasized'
              }
            },
          // Its lower row: no top edge, under the divider.
          '& tr[data-pair=first]:hover + tr[data-row-index][data-pair=second], & tr[data-row-index][data-pair=second]:hover':
            {
              '--row-outline': 'var(--row-accent)',
              '--outline-top': '0px',
              '--outline-bottom': '1px'
            },
          // A row's links show at its right edge while it is hovered or
          // focused, and always on touch screens, which cannot hover.
          '& [data-record-links]': {
            position: 'absolute',
            insetY: 0,
            right: 0,
            paddingStart: 1,
            paddingEnd: { base: 2, md: 3 },
            background: 'inherit',
            boxShadow:
              'inset 0 var(--outline-top, 0px) 0 var(--row-outline, transparent), inset 0 calc(var(--outline-bottom, 0px) * -1) 0 var(--row-outline, transparent), inset -1px 0 0 var(--row-outline, transparent)',
            opacity: 0,
            pointerEvents: 'none'
          },
          '& tr:is(:hover, :focus-within) [data-record-links]': {
            opacity: 1,
            pointerEvents: 'auto'
          },
          '@media (hover: none)': {
            '& [data-record-links]': { opacity: 1, pointerEvents: 'auto' }
          }
        }}
        {...bodyProps}
      >
        {table.getRowModel().rows.map((row) => {
          const entry = row.original

          if (entry.kind === 'omitted-error') {
            return (
              <Table.Row key={row.id} data-omitted>
                <Table.Cell colSpan={columns.length + 2} paddingY={2}>
                  <OmittedErrorNotice
                    position='sticky'
                    left={0}
                    width={{
                      base: '16rem',
                      sm: '28rem',
                      lg: '20rem',
                      xl: '34rem'
                    }}
                    entry={entry}
                  />
                </Table.Cell>
              </Table.Row>
            )
          }

          const highlighted = entry.rowIndex === highlightedRow

          return (
            <Table.Row
              key={row.id}
              ref={highlighted ? highlightRef : undefined}
              data-highlighted={highlighted || undefined}
              data-interpretation={entry.cells[interpretationIndex]}
              data-pair={pairs[row.index]}
              data-row-index={entry.rowIndex}
              data-striped={stripes[row.index] || undefined}
            >
              {row.getAllCells().map((cell) =>
                cell.column.id === actionsColumnId ? (
                  <Table.Cell key={cell.id} data-actions>
                    <table.FlexRender cell={cell} />
                  </Table.Cell>
                ) : (
                  <Table.Cell key={cell.id} data-value>
                    <table.FlexRender cell={cell} />
                  </Table.Cell>
                )
              )}
            </Table.Row>
          )
        })}
      </Table.Body>
      {tooltip}
    </Table.Root>
  )
}
