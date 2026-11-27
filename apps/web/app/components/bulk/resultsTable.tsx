import { useEffect, useMemo, useRef } from 'react'
import { FmtTag } from '@/components/landing/primitives'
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
import { entryNumbering } from './workbenchModel'

export type ResultsTableEntry = BulkCsvRowEntry | BulkOmittedErrorEntry

const features = tableFeatures({})
const helper = createColumnHelper<typeof features, ResultsTableEntry>()

const interpretationPalettes: Record<Interpretation, 'blue' | 'lime' | 'gray'> =
  { xy: 'blue', yx: 'lime', 'n/a': 'gray' }

const isInterpretation = (value: string): value is Interpretation =>
  value in interpretationPalettes

interface ResultsTableProps {
  /** The export's CSV header row, in order. */
  columns: string[]
  /** Only the rows to render: the sample, or one page of full results. */
  entries: ResultsTableEntry[]
  highlightedRow: number | null
  /** Index of the generated interpretation column within `columns`. */
  interpretationIndex: number
}

export const ResultsTable = ({
  columns,
  entries,
  highlightedRow,
  interpretationIndex
}: ResultsTableProps) => {
  const highlightRef = useRef<HTMLTableRowElement>(null)
  const numbering = useMemo(() => entryNumbering(entries), [entries])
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

                // The exported value itself, tinted to match the map legend.
                return index === interpretationIndex &&
                  isInterpretation(value) ? (
                  <FmtTag colorPalette={interpretationPalettes[value]}>
                    {value}
                  </FmtTag>
                ) : (
                  value
                )
              }
            }
          )
        )
      ]),
    [columns, interpretationIndex, numbering]
  )
  const table = useTable({ features, columns: columnDefs, data: entries })

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: 'center' })
  }, [highlightedRow, entries])

  return (
    <Table.Root size='sm' stickyHeader>
      <Table.Header>
        {table.getHeaderGroups().map((group) => (
          <Table.Row key={group.id} background='bg.muted'>
            {group.headers.map((header) => (
              <Table.ColumnHeader
                key={header.id}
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
            fontSize: 'xs',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          },
          '& td[data-value]:first-of-type': { color: 'fg.muted' }
        }}
      >
        {table.getRowModel().rows.map((row) => {
          const entry = row.original

          if (entry.kind === 'omitted-error') {
            return (
              <Table.Row key={row.id} background='bg.subtle'>
                <Table.Cell colSpan={columns.length + 1} paddingY={2}>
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
              background={highlighted ? 'blue.subtle' : undefined}
              data-row-index={entry.rowIndex}
            >
              {row.getAllCells().map((cell) => (
                <Table.Cell key={cell.id} data-value>
                  <table.FlexRender cell={cell} />
                </Table.Cell>
              ))}
            </Table.Row>
          )
        })}
      </Table.Body>
    </Table.Root>
  )
}
