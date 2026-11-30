import { useMemo, useState } from 'react'
import { surfaceColor } from '@/components/landing/primitives'
import type { BulkOutputFormat } from '@/lib/bulk/constants'
import type { BulkConversionView } from '@/lib/bulk/conversionState'
import type { BulkOptions } from '@/lib/bulk/options'
import {
  BULK_PAGE_SIZE,
  bulkCsvPage,
  bulkGeoJsonPage,
  bulkPageWindow
} from '@/lib/bulk/results'
import type {
  BulkSamplePreview,
  BulkSamplePreviewResult
} from '@/lib/bulk/sample'
import { csvColumns } from '@/lib/bulk/serialize'
import {
  Alert,
  Button,
  ButtonGroup,
  EmptyState,
  Flex,
  IconButton,
  Pagination,
  Skeleton,
  Span,
  Stack,
  Tabs,
  Tag,
  Text
} from '@chakra-ui/react'
import {
  LuCheckCheck,
  LuChevronLeft,
  LuChevronRight,
  LuFileSpreadsheet,
  LuListChecks
} from 'react-icons/lu'

import { BulkMapPanel } from './bulkMapPanel'
import { GeoJsonEntries } from './geoJsonEntries'
import { resultsTabs, type RecordLinkTargets } from './recordLinks'
import { ResultsTable } from './resultsTable'
import { scrollShadows } from './scrollShadows'
import { UploadDropzone } from './uploadDropzone'
import {
  recordFields,
  rowRangeLabel,
  viewRowTarget,
  workbenchMapPoints,
  type BulkResultsTab,
  type BulkWorkbenchResults
} from './workbenchModel'

// The center stretches to fill the content column, which the shell sizes:
// the viewport under the header, less the action bar below lg.

const count = (value: number) => value.toLocaleString('en-US')

interface FileSelection {
  onRejectedFile: () => void
  onSelectedFile: (file: File | null) => void
}

interface WorkbenchCenterProps extends FileSelection {
  file: File | null
  fileError: string
  headers: string[]
  isInspecting: boolean
  onSelectAllFormats: () => void
  // Switches the results view, for a record link.
  onShowTab: (tab: BulkResultsTab) => void
  options: BulkOptions | null
  // The files being built; a view of a file that is off cannot be linked to.
  outputs: BulkOutputFormat[]
  preview: BulkSamplePreview | null
  tab: BulkResultsTab
  view: BulkConversionView<BulkWorkbenchResults>
}

const FileError = ({
  message,
  ...rest
}: { message: string } & Alert.RootProps) => (
  <Alert.Root size='sm' status='error' variant='subtle' {...rest}>
    <Alert.Indicator />
    <Alert.Content>
      <Alert.Title>This file cannot be used</Alert.Title>
      <Alert.Description>{message}</Alert.Description>
    </Alert.Content>
  </Alert.Root>
)

// The open file, shown in the page header beside the title, as tall as the
// buttons beside it. Its close button clears the file, back to the upload.
export const FileTag = ({
  file,
  inputCount,
  onRemove
}: {
  file: File
  inputCount?: number
  onRemove: () => void
}) => (
  <Tag.Root
    // Narrower from lg, where it shares one header row with the title and
    // the view tabs.
    maxWidth={{
      base: '14rem',
      sm: '18rem',
      lg: '10rem',
      xl: '18rem',
      '2xl': '26rem'
    }}
    rounded='l2'
    size='xl'
    variant='surface'
  >
    <Tag.StartElement>
      <LuFileSpreadsheet />
    </Tag.StartElement>
    <Tag.Label textStyle='xs' truncate>
      {file.name}
    </Tag.Label>
    {/* Outside the label so only the file name truncates. */}
    {inputCount === undefined ? null : (
      <Span flexShrink={0} color='fg.muted' fontSize='xs' whiteSpace='nowrap'>
        · {count(inputCount)} records
      </Span>
    )}
    <Tag.EndElement>
      <Tag.CloseTrigger aria-label='Remove file' onClick={onRemove} />
    </Tag.EndElement>
  </Tag.Root>
)

// The center column: an upload drop zone until a file is chosen, then the
// live sample preview, which becomes the full results after conversion.
export const WorkbenchCenter = ({
  file,
  fileError,
  headers,
  isInspecting,
  onRejectedFile,
  onSelectAllFormats,
  onSelectedFile,
  onShowTab,
  options,
  outputs,
  preview,
  tab,
  view
}: WorkbenchCenterProps) => {
  const selection = { onRejectedFile, onSelectedFile }

  if (!file) {
    return (
      <Flex flexDirection='column' flex={1} gap={4}>
        {fileError ? <FileError message={fileError} /> : null}
        <UploadDropzone invalid={Boolean(fileError)} {...selection} />
      </Flex>
    )
  }

  if (!isInspecting && options?.formats.length === 0) {
    return (
      <Flex flexDirection='column' flex={1} gap={4}>
        {fileError ? <FileError message={fileError} /> : null}
        <NoFormats onSelectAllFormats={onSelectAllFormats} />
      </Flex>
    )
  }

  if (isInspecting || !preview || !options || preview.status === 'error') {
    return (
      <Flex flexDirection='column' flex={1} gap={4}>
        {fileError ? <FileError message={fileError} /> : null}
        {preview?.status === 'error' && !isInspecting ? (
          <Alert.Root
            alignSelf='start'
            status={
              preview.problem.code === 'invalid_request' ? 'warning' : 'error'
            }
            variant='subtle'
            rounded='lg'
          >
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                {preview.problem.code === 'invalid_request'
                  ? 'Finish the conversion settings'
                  : 'This file cannot be converted'}
              </Alert.Title>
              <Alert.Description>{preview.problem.message}</Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : (
          <Skeleton flex={1} rounded='lg' />
        )}
      </Flex>
    )
  }

  return (
    <ReadyCenter
      fileError={fileError}
      headers={headers}
      onShowTab={onShowTab}
      options={options}
      outputs={outputs}
      preview={preview}
      tab={tab}
      view={view}
    />
  )
}

// With every format off there is nothing to preview or convert: say so in
// the center, with a quick way back to all of them.
const NoFormats = ({
  onSelectAllFormats
}: {
  onSelectAllFormats: () => void
}) => (
  <EmptyState.Root
    alignItems='center'
    justifyContent='center'
    flex={1}
    display='flex'
    size='sm'
  >
    <EmptyState.Content>
      <EmptyState.Indicator
        boxSize={10}
        color='fg.muted'
        background='bg.panel'
        borderWidth='1px'
        borderColor='border'
        shadow='xs'
        rounded='l2'
        textStyle='lg'
      >
        <LuListChecks />
      </EmptyState.Indicator>
      <Stack alignItems='center' gap={1} textAlign='center'>
        <EmptyState.Title>No output formats selected</EmptyState.Title>
        <EmptyState.Description maxWidth='xs'>
          Choose at least one format under Formats to preview the conversion.
        </EmptyState.Description>
      </Stack>
      <Button onClick={onSelectAllFormats} size='xs' variant='outline'>
        <LuCheckCheck />
        Select all formats
      </Button>
    </EmptyState.Content>
  </EmptyState.Root>
)

// Until the file is converted, the results shown are the live sample: a thin
// orange rule along the top of the content says so, with a tab hanging from
// it. Sticky, and no height of its own, so it stays in view without moving
// anything below it.
export const PreviewingNotice = ({ changed }: { changed: boolean }) => (
  <Flex
    position='sticky'
    zIndex={3}
    // Below lg the page scrolls under the sticky app bar and page header;
    // stick just below them.
    top={{ base: 'calc({sizes.12} + var(--page-header-height, 0px))', lg: 0 }}
    alignItems='flex-start'
    justifyContent='center'
    height={0}
    _before={{
      content: '""',
      position: 'absolute',
      top: 0,
      insetX: 0,
      height: '2px',
      background: 'orange.400'
    }}
    pointerEvents='none'
    role='status'
  >
    <Text
      color='orange.950'
      fontSize='2xs'
      fontWeight='semibold'
      background='orange.300'
      borderBottomRadius='sm'
      paddingX={2}
      paddingY={0.5}
    >
      {changed
        ? 'Parameters changed: Previewing live sample'
        : 'Previewing live sample'}
    </Text>
  </Flex>
)

interface ReadyCenterProps {
  fileError: string
  headers: string[]
  onShowTab: (tab: BulkResultsTab) => void
  options: BulkOptions
  outputs: BulkOutputFormat[]
  preview: BulkSamplePreviewResult
  tab: BulkResultsTab
  view: BulkConversionView<BulkWorkbenchResults>
}

// The CSV table and GeoJSON cards fill the pane edge to edge, as the map
// does, and scroll, with shadows at the cut edges.
const dataPanelStyle = {
  flex: 1,
  overflow: 'auto',
  padding: 0,
  css: scrollShadows('x')
} satisfies Omit<Tabs.ContentProps, 'value'>

const ReadyCenter = ({
  fileError,
  headers,
  onShowTab,
  options,
  outputs,
  preview,
  tab,
  view
}: ReadyCenterProps) => {
  const full = view.results?.full ?? null
  // The page, and the record row in focus, belong to the data currently
  // shown; new full results or a new sample start again from the first page.
  // The focused row is shared by all three views: highlighted in the CSV and
  // GeoJSON, and selected, with its popup open, on the map.
  const data = full ?? preview
  const [focus, setFocus] = useState({
    data,
    pageIndex: 0,
    rowIndex: null as number | null
  })
  const { pageIndex, rowIndex: highlightedRow } =
    focus.data === data ? focus : { pageIndex: 0, rowIndex: null }

  const pageWindow = full ? bulkPageWindow(full.rowCount, pageIndex) : null
  const columns = full?.csv?.columns ?? preview.csv.columns
  const interpretationIndex = columns.indexOf(
    csvColumns(headers, options.formats).names.interpretation
  )
  const sampleRows = useMemo(
    () => preview.csv.entries.filter((entry) => entry.kind === 'row'),
    [preview]
  )
  // Memoized per page so only the current page is sliced and formatted.
  const csvEntries = useMemo(
    () =>
      full
        ? bulkCsvPage(full, bulkPageWindow(full.rowCount, pageIndex))
        : preview.csv.entries,
    [full, pageIndex, preview]
  )
  const geoJsonEntries = useMemo(
    () =>
      full
        ? bulkGeoJsonPage(full, bulkPageWindow(full.rowCount, pageIndex))
        : preview.geojson.entries,
    [full, pageIndex, preview]
  )
  const mapPoints = workbenchMapPoints(view, preview)
  const plottedRows = useMemo(
    () =>
      new Set(
        mapPoints?.map.points.features.map(
          ({ properties }) => properties.rowIndex
        )
      ),
    [mapPoints?.map]
  )

  const fieldsForRow = (rowIndex: number) =>
    full
      ? recordFields(
          headers,
          full.csv
            ? { cells: full.csv.rows[rowIndex] }
            : {
                feature:
                  full.geojson?.features[
                    full.geojson.featureIndexes[rowIndex] ?? -1
                  ]
              }
        )
      : recordFields(headers, { cells: sampleRows[rowIndex]?.cells })

  // Focuses a row (or clears the focus) and turns to the page that holds it.
  const focusRow = (rowIndex: number | null) =>
    setFocus({
      data,
      pageIndex:
        rowIndex === null
          ? pageIndex
          : viewRowTarget(rowIndex, full ? 'full' : 'sample').pageIndex,
      rowIndex
    })

  // A record link: the same row, in another view.
  const links: RecordLinkTargets = {
    // Only a row with a point is on the map, or a feature in the GeoJSON.
    canShow: (target, rowIndex) =>
      target === 'csv' || plottedRows.has(rowIndex),
    onShow: (target, rowIndex) => {
      focusRow(rowIndex)
      onShowTab(target)
    },
    tabs: resultsTabs.flatMap(({ value }) =>
      value !== tab && (value === 'map' || outputs.includes(value))
        ? [value]
        : []
    )
  }

  // The map fills the content edge to edge, as on the Convert page.
  if (tab === 'map') {
    return (
      <Flex flexDirection='column' flex={1}>
        {fileError ? <FileError margin={4} message={fileError} /> : null}
        <Tabs.Content
          value='map'
          flexDirection='column'
          flex={1}
          display='flex'
          padding={0}
        >
          {mapPoints ? (
            <BulkMapPanel
              key={mapPoints.scope}
              fieldsForRow={fieldsForRow}
              focusedRow={highlightedRow}
              links={links}
              map={mapPoints.map}
              onFocusRow={focusRow}
              scope={
                mapPoints.scope === 'full'
                  ? 'Every result in the converted file'
                  : `Sample · first ${count(preview.sampledInputCount)} records`
              }
            />
          ) : null}
        </Tabs.Content>
      </Flex>
    )
  }

  const summary =
    full && pageWindow
      ? `${rowRangeLabel(pageWindow, full.rowCount)} · from ${count(preview.inputCount)} records`
      : `Expected output for the first ${count(preview.sampledInputCount)} of ${count(preview.inputCount)} records · ${count(preview.exportedRowCount)} ${preview.exportedRowCount === 1 ? 'row' : 'rows'}${
          preview.omittedErrorCount > 0
            ? ` · ${count(preview.omittedErrorCount)} preview-only`
            : ''
        }`
  return (
    // The tabs' root wraps the whole workbench, so their list can sit in the
    // page header; this only stacks the panel and its summary. The summary
    // follows the rows, and stays in view once they outgrow the pane.
    <Flex flexDirection='column' flex={1} maxHeight='full'>
      {fileError ? <FileError margin={4} message={fileError} /> : null}

      <Tabs.Content value='csv' {...dataPanelStyle}>
        <ResultsTable
          columns={columns}
          entries={csvEntries}
          highlightedRow={highlightedRow}
          interpretationIndex={interpretationIndex}
          links={links}
        />
      </Tabs.Content>

      {/* The features are cards already, so they keep the pane's inset. */}
      <Tabs.Content
        value='geojson'
        flex={1}
        overflow='auto'
        padding={{ base: 4, md: 6 }}
      >
        <GeoJsonEntries
          entries={geoJsonEntries}
          highlightedRow={highlightedRow}
          links={links}
        />
      </Tabs.Content>

      <Flex
        as='footer'
        // Stays in view while the page scrolls past long results: at the
        // bottom, just above the action bar when that sits there too.
        position='sticky'
        zIndex={2}
        bottom='var(--bulk-actions-height, 0px)'
        alignItems='center'
        justifyContent='space-between'
        flexWrap='wrap'
        flexShrink={0}
        gap={2}
        minHeight='11'
        background={surfaceColor}
        borderTop='1px solid {colors.border}'
        paddingX={{ base: 4, md: 6 }}
        paddingY={1.5}
      >
        <Text color='fg.muted' fontSize='xs'>
          {summary}
        </Text>
        {full && pageWindow ? (
          <Pagination.Root
            count={full.rowCount}
            onPageChange={(details) =>
              setFocus({ data, pageIndex: details.page - 1, rowIndex: null })
            }
            page={pageWindow.pageIndex + 1}
            pageSize={BULK_PAGE_SIZE}
          >
            <ButtonGroup size='xs' variant='ghost'>
              <Pagination.PrevTrigger asChild>
                <IconButton aria-label='Previous page'>
                  <LuChevronLeft />
                </IconButton>
              </Pagination.PrevTrigger>
              <Pagination.Items
                ellipsis={
                  <Text color='fg.muted' hideBelow='md' paddingX={1}>
                    …
                  </Text>
                }
                render={(page) => (
                  <IconButton
                    hideBelow='md'
                    variant={{ base: 'ghost', _selected: 'outline' }}
                  >
                    {page.value}
                  </IconButton>
                )}
              />
              <Pagination.PageText
                hideFrom='md'
                color='fg.muted'
                fontSize='xs'
                format='compact'
              />
              <Pagination.NextTrigger asChild>
                <IconButton aria-label='Next page'>
                  <LuChevronRight />
                </IconButton>
              </Pagination.NextTrigger>
            </ButtonGroup>
          </Pagination.Root>
        ) : null}
      </Flex>
    </Flex>
  )
}
