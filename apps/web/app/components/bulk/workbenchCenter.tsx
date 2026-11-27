import { useMemo, useState, type ReactNode } from 'react'
import { bulkOutputFormats, type BulkOutputFormat } from '@/lib/bulk/constants'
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
  ButtonGroup,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Pagination,
  SegmentGroup,
  Skeleton,
  Spacer,
  Span,
  Spinner,
  Stack,
  Status,
  Tabs,
  Tag,
  Text,
  type HeadingProps
} from '@chakra-ui/react'
import {
  LuChevronLeft,
  LuChevronRight,
  LuFileSpreadsheet,
  LuMap,
  LuTable2
} from 'react-icons/lu'

import { BulkMapPanel } from './bulkMapPanel'
import { GeoJsonEntries } from './geoJsonEntries'
import { ResultsTable } from './resultsTable'
import { scrollShadows } from './scrollShadows'
import { ChangeFileButton, UploadDropzone } from './uploadDropzone'
import { useHorizontalOverflow } from './useHorizontalOverflow'
import {
  activePreviewOutput,
  recordFields,
  rowRangeLabel,
  viewRowTarget,
  workbenchMapPoints,
  type BulkResultsTab,
  type BulkWorkbenchResults
} from './workbenchModel'

const outputLabels: Record<BulkOutputFormat, string> = {
  csv: 'CSV',
  geojson: 'GeoJSON'
}

// From lg the shell gives the center a definite height; below lg the center
// takes most of the viewport and the settings follow it.
const centerHeight = { base: 'calc(100dvh - 14.5rem)', lg: 'full' }

const count = (value: number) => value.toLocaleString('en-US')

// Matches PageHeader's title from md, so every sidebar page shares one title.
const Title = (props: HeadingProps) => (
  <Heading
    as='h1'
    fontSize={{ base: 'xl', md: '3xl' }}
    fontWeight='bold'
    lineHeight='1.1'
    letterSpacing='-0.02em'
    {...props}
  >
    Bulk conversion
  </Heading>
)

interface FileSelection {
  onRejectedFile: () => void
  onSelectedFile: (file: File | null) => void
}

interface WorkbenchCenterProps extends FileSelection {
  description: string
  file: File | null
  fileError: string
  headers: string[]
  inputCount?: number
  isInspecting: boolean
  options: BulkOptions | null
  outputs: BulkOutputFormat[]
  preview: BulkSamplePreview | null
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

const FileTag = ({ file, inputCount }: { file: File; inputCount?: number }) => (
  <Tag.Root css={fileTagWidths} size='md' variant='surface'>
    <Tag.StartElement>
      <LuFileSpreadsheet />
    </Tag.StartElement>
    <Tag.Label truncate>{file.name}</Tag.Label>
    {/* Outside the label so only the file name truncates. */}
    {inputCount === undefined ? null : (
      <Span flexShrink={0} color='fg.muted' fontSize='xs' whiteSpace='nowrap'>
        · {count(inputCount)} records
      </Span>
    )}
  </Tag.Root>
)

// Capped per header width (a container query, so it also adapts when the app
// sidebar is expanded or collapsed) so a long file name truncates instead of
// moving the rest of the header. On one line from 40rem; each width leaves
// room for the title, Change file, and the widest status.
const wideHeader = '@container (min-width: 40rem)'
const fileTagWidths = {
  maxWidth: 'calc(100% - 7.5rem)',
  [wideHeader]: { maxWidth: '11rem' },
  '@container (min-width: 46rem)': { maxWidth: '17rem' },
  '@container (min-width: 52rem)': { maxWidth: '23rem' },
  '@container (min-width: 60rem)': { maxWidth: '30rem' }
}

/**
 * The first header row: title, file, and status. A grid with fixed tracks, so
 * no control changes row when the file name, outputs, or status change.
 */
const HeaderRow = ({
  file,
  inputCount,
  selection,
  status
}: {
  file: File
  inputCount?: number
  selection: FileSelection
  status: ReactNode
}) => (
  <Grid
    alignItems='center'
    gridRowGap={2}
    gridColumnGap={3}
    css={{
      gridTemplateColumns: '1fr auto',
      gridTemplateAreas: '"title status" "file file"',
      [wideHeader]: {
        gridTemplateColumns: 'auto 1fr auto',
        gridTemplateAreas: '"title file status"'
      }
    }}
  >
    <Title gridArea='title' whiteSpace='nowrap' />
    <HStack gap={2} gridArea='file'>
      <FileTag file={file} inputCount={inputCount} />
      <ChangeFileButton {...selection} />
    </HStack>
    {status}
  </Grid>
)

const ConversionStatus = ({
  full,
  view
}: {
  full: boolean
  view: BulkConversionView<BulkWorkbenchResults>
}) =>
  view.mode === 'converting' ? (
    <HStack gap={2} gridArea='status' color='fg.muted' fontSize='sm'>
      <Spinner size='xs' />
      Converting…
    </HStack>
  ) : (
    <Status.Root gridArea='status' colorPalette={full ? 'blue' : 'gray'}>
      <Status.Indicator background={full ? undefined : 'fg.subtle'} />
      {full ? 'Full results' : 'Live sample'}
    </Status.Root>
  )

// The center column: an upload drop zone until a file is chosen, then the
// live sample preview, which becomes the full results after conversion.
export const WorkbenchCenter = ({
  description,
  file,
  fileError,
  headers,
  inputCount,
  isInspecting,
  onRejectedFile,
  onSelectedFile,
  options,
  outputs,
  preview,
  view
}: WorkbenchCenterProps) => {
  const selection = { onRejectedFile, onSelectedFile }

  if (!file) {
    return (
      <Stack gap={4}>
        {/* Same title block as PageHeader on the other app pages. */}
        <Stack as='header' gap={2}>
          <Title />
          <Text maxWidth='2xl' color='fg.muted'>
            {description}
          </Text>
          {fileError ? <FileError marginTop={2} message={fileError} /> : null}
        </Stack>
        <UploadDropzone invalid={Boolean(fileError)} {...selection} />
      </Stack>
    )
  }

  if (isInspecting || !preview || !options || preview.status === 'error') {
    return (
      <Grid gridGap={4} gridTemplateRows='auto 1fr' height={centerHeight}>
        <Stack as='header' gap={3} css={{ containerType: 'inline-size' }}>
          <HeaderRow
            file={file}
            inputCount={inputCount}
            selection={selection}
            status={null}
          />
          {fileError ? <FileError message={fileError} /> : null}
        </Stack>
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
          <Skeleton rounded='lg' />
        )}
      </Grid>
    )
  }

  return (
    <ReadyCenter
      file={file}
      fileError={fileError}
      headers={headers}
      inputCount={inputCount}
      options={options}
      outputs={outputs}
      preview={preview}
      view={view}
      {...selection}
    />
  )
}

interface ReadyCenterProps extends FileSelection {
  file: File
  fileError: string
  headers: string[]
  inputCount?: number
  options: BulkOptions
  outputs: BulkOutputFormat[]
  preview: BulkSamplePreviewResult
  view: BulkConversionView<BulkWorkbenchResults>
}

const ReadyCenter = ({
  file,
  fileError,
  headers,
  inputCount,
  options,
  outputs,
  preview,
  view,
  ...selection
}: ReadyCenterProps) => {
  const [tab, setTab] = useState<BulkResultsTab>('data')
  const [chosenOutput, setChosenOutput] = useState<BulkOutputFormat | null>(
    null
  )
  const full = view.results?.full ?? null
  // Page and highlighted row belong to the data currently shown; new full
  // results or a new sample start again from the first page.
  const data = full ?? preview
  const [focus, setFocus] = useState({
    data,
    pageIndex: 0,
    rowIndex: null as number | null
  })
  const { pageIndex, rowIndex: highlightedRow } =
    focus.data === data ? focus : { pageIndex: 0, rowIndex: null }

  const output = activePreviewOutput(outputs, chosenOutput)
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
  // From lg a plain CSV sample (at most ten one-line rows) is short enough to
  // size the card to its rows, with the summary right below it. Full results,
  // GeoJSON, and preview-only error notices keep filling the column.
  const fitsSample =
    !full &&
    tab === 'data' &&
    output === 'csv' &&
    preview.omittedErrorCount === 0

  const fieldsForRow = (rowIndex: number) =>
    full
      ? recordFields(
          headers,
          full.csv
            ? { cells: full.csv.rows[rowIndex] }
            : { feature: full.geojson?.features[rowIndex] }
        )
      : recordFields(headers, { cells: sampleRows[rowIndex]?.cells })

  const viewRow = (rowIndex: number) => {
    const target = viewRowTarget(rowIndex, full ? 'full' : 'sample')

    setTab(target.tab)
    setFocus({ data, pageIndex: target.pageIndex, rowIndex })
  }

  // The table scrolls sideways; say so in the summary while it overflows.
  const table = useHorizontalOverflow<HTMLDivElement>(
    [tab, output, columns.length, pageIndex, full ? 'full' : 'sample'].join()
  )
  const scrollHint =
    tab === 'data' && output === 'csv' && table.overflowing
      ? ' · Scroll sideways for more columns'
      : ''

  const summary =
    tab === 'map' && mapPoints
      ? mapPoints.scope === 'full'
        ? 'Every successful result in the converted file.'
        : `Successful results for the first ${count(preview.sampledInputCount)} records.`
      : full && pageWindow
        ? `${rowRangeLabel(pageWindow, full.rowCount)} · from ${count(preview.inputCount)} records`
        : `Expected output for the first ${count(preview.sampledInputCount)} of ${count(preview.inputCount)} records · ${count(preview.exportedRowCount)} ${preview.exportedRowCount === 1 ? 'row' : 'rows'}${
            preview.omittedErrorCount > 0
              ? ` · ${count(preview.omittedErrorCount)} preview-only`
              : ''
          }`

  return (
    <Tabs.Root
      lazyMount
      onValueChange={(details) => setTab(details.value as BulkResultsTab)}
      size='sm'
      unmountOnExit
      value={tab}
      variant='enclosed'
      gridGap={3}
      gridTemplateRows={{
        base: 'auto 1fr auto',
        lg: fitsSample ? 'auto auto 1fr' : 'auto 1fr auto'
      }}
      height={centerHeight}
      _horizontal={{ display: 'grid' }}
    >
      <Stack as='header' gap={3} css={{ containerType: 'inline-size' }}>
        <HeaderRow
          file={file}
          inputCount={inputCount}
          selection={selection}
          status={<ConversionStatus full={full !== null} view={view} />}
        />
        {/* The toolbar keeps both controls in place: the output switch is
            always rendered, hidden on the Map tab, with unselected outputs
            disabled rather than removed. */}
        <Flex alignItems='center' gap={3}>
          <Tabs.List>
            <Tabs.Trigger value='data'>
              <LuTable2 />
              Data
            </Tabs.Trigger>
            <Tabs.Trigger value='map'>
              <LuMap />
              Map
            </Tabs.Trigger>
          </Tabs.List>
          <Spacer />
          <SegmentGroup.Root
            visibility={tab === 'map' ? 'hidden' : 'visible'}
            aria-label='Preview output'
            onValueChange={(details) =>
              setChosenOutput(details.value as BulkOutputFormat)
            }
            size='sm'
            value={output}
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items
              items={bulkOutputFormats.map((value) => ({
                value,
                label: outputLabels[value],
                disabled: !outputs.includes(value)
              }))}
            />
          </SegmentGroup.Root>
        </Flex>
        {fileError ? <FileError message={fileError} /> : null}
        {view.parametersChanged && !full ? (
          <Alert.Root size='sm' status='warning' variant='subtle'>
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                Parameters changed since the last conversion
              </Alert.Title>
              <Alert.Description>
                Showing the live sample again. Convert the file to refresh the
                full results and downloads.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}
      </Stack>

      <Tabs.Content
        ref={table.ref}
        value='data'
        overflow='auto'
        padding={0}
        borderWidth='1px'
        borderColor='border'
        css={scrollShadows('x')}
        rounded='lg'
      >
        {output === 'csv' ? (
          <ResultsTable
            columns={columns}
            entries={csvEntries}
            highlightedRow={highlightedRow}
            interpretationIndex={interpretationIndex}
          />
        ) : (
          <GeoJsonEntries
            entries={geoJsonEntries}
            highlightedRow={highlightedRow}
          />
        )}
      </Tabs.Content>

      <Tabs.Content value='map' padding={0}>
        {mapPoints ? (
          <BulkMapPanel
            key={mapPoints.scope}
            fieldsForRow={fieldsForRow}
            map={mapPoints.map}
            onViewRow={viewRow}
          />
        ) : null}
      </Tabs.Content>

      <Flex
        as='footer'
        alignItems='center'
        justifyContent='space-between'
        flexWrap='wrap'
        alignSelf='start'
        gap={2}
      >
        <Text color='fg.muted' fontSize='xs'>
          {summary}
          {scrollHint}
        </Text>
        {full && pageWindow && tab === 'data' ? (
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
    </Tabs.Root>
  )
}
