import { useCallback, useState } from 'react'
import { AppShell } from '@/components/app'
import { lgQuery, Tooltip, useMatchMedia } from '@/components/ui'
import type { AppUser } from '@/lib/appUser.server'
import { Flex, Span, Tabs } from '@chakra-ui/react'
import { useStore } from '@tanstack/react-form'

import {
  allFormatSelections,
  separateColumnsAreDistinct,
  type BulkFormatOption,
  type BulkFormDefaults
} from './bulkFormTypes'
import { ConversionOptionsStep } from './conversionOptionsStep'
import { CoordinateMappingStep } from './coordinateMappingStep'
import { DownloadResultsStep } from './downloadResultsStep'
import { ErrorHandlingStep } from './errorHandlingStep'
import { resultsTabs } from './recordLinks'
import { RailActions, SettingsDrawer, SettingsRail } from './settingsRail'
import { ChangeFileButton } from './uploadDropzone'
import { useBulkWorkbench } from './useBulkWorkbench'
import { FileTag, PreviewingNotice, WorkbenchCenter } from './workbenchCenter'
import {
  activeResultsTab,
  chooseResultsTab,
  type BulkResultsChoice,
  type BulkResultsTab
} from './workbenchModel'

export type { BulkFormatOption } from './bulkFormTypes'

interface BulkWorkbenchProps {
  // Where the form's options start, from the user's preferences.
  defaults?: BulkFormDefaults
  description: string
  formatOptions: BulkFormatOption[]
  title: string
  user?: AppUser
}

const rejectedFileMessage =
  'Choose a CSV, TXT, or GeoJSON file no larger than 10MB.'

// The bulk workbench: the upload, live sample preview, and full results fill
// the content; once a file is chosen, conversion settings and actions sit in
// the left-hand rail. The open file and the Data / Map tabs live in the page
// header.
export const BulkWorkbench = ({
  defaults,
  description,
  formatOptions,
  title,
  user
}: BulkWorkbenchProps) => {
  const {
    download,
    error,
    form,
    handleSelectedFile,
    inspection,
    isInspecting,
    options,
    preview,
    setError,
    setFormatChecked,
    setOutputChecked,
    setOutputOrderChecked,
    source,
    values,
    view
  } = useBulkWorkbench(formatOptions, defaults)
  const canSubmit = useStore(form.store, (state) => state.canSubmit)
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const inputCount = source?.status === 'ready' ? source.inputCount : undefined
  const [choice, setChoice] = useState<BulkResultsChoice>({
    output: null,
    map: false
  })
  const tab = activeResultsTab(values.outputs, choice)
  // The results (and so their tabs) show once the file is read and previews.
  const ready =
    values.file !== null &&
    !isInspecting &&
    options !== null &&
    preview !== null &&
    preview.status !== 'error'
  const selection = {
    onRejectedFile: () => setError(rejectedFileMessage),
    onSelectedFile: (selected: File | null) => void handleSelectedFile(selected)
  }

  // From lg, as the shell lays out its rail, the settings are a rail beside
  // the results; below it they sit in a bottom drawer, opened from the action
  // bar at the page's foot.
  // Client only: the settings first show once a file is chosen.
  const wide = useMatchMedia(lgQuery)
  const [settingsOpen, setSettingsOpen] = useState(false)
  // Below lg the action bar sits at the page's foot, and the results'
  // footer sticks just above it, so it follows the bar's height (an error
  // message makes it taller).
  const barBelowResults = values.file !== null && !wide
  const [barHeight, setBarHeight] = useState(0)
  const measureBar = useCallback((bar: HTMLDivElement | null) => {
    if (!bar) return
    const observer = new ResizeObserver(() => setBarHeight(bar.offsetHeight))
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  const actions = {
    canConvert:
      canSubmit &&
      inspection !== null &&
      !isInspecting &&
      preview?.status === 'ready',
    isSubmitting,
    onConvert: () => void form.handleSubmit(),
    onDownload: download,
    outputs: values.outputs,
    view
  }

  const settings = (
    <>
      {inspection ? (
        <CoordinateMappingStep
          altitudeColumn={values.altitudeColumn}
          coordinateColumn={values.coordinateColumn}
          csvMappingType={values.csvMappingType}
          inspection={inspection}
          latitudeColumn={values.latitudeColumn}
          longitudeColumn={values.longitudeColumn}
          onAltitudeColumnChange={(value) =>
            form.setFieldValue('altitudeColumn', value)
          }
          onCoordinateColumnChange={(value) =>
            form.setFieldValue('coordinateColumn', value)
          }
          onCsvMappingTypeChange={(value) =>
            form.setFieldValue('csvMappingType', value)
          }
          onLatitudeColumnChange={(value) =>
            form.setFieldValue('latitudeColumn', value)
          }
          onLongitudeColumnChange={(value) =>
            form.setFieldValue('longitudeColumn', value)
          }
          separateColumnsAreDistinct={separateColumnsAreDistinct(values)}
        />
      ) : null}
      <ConversionOptionsStep
        formatOptions={formatOptions}
        formatSelections={values.formatSelections}
        onFormatCheckedChange={setFormatChecked}
        onOutputOrderCheckedChange={setOutputOrderChecked}
        onFormatSelectionsChange={(selections) =>
          form.setFieldValue('formatSelections', selections)
        }
        onOrderChange={(order) => form.setFieldValue('order', order)}
        onPadDecimalsChange={(checked) =>
          form.setFieldValue('padDecimals', checked)
        }
        onPrecisionChange={(precision) =>
          form.setFieldValue('precision', precision)
        }
        order={values.order}
        padDecimals={values.padDecimals}
        precision={values.precision}
        showOrderOptions={
          !inspection ||
          inspection.fileType === 'txt' ||
          (inspection.fileType === 'csv' && values.csvMappingType === 'single')
        }
      />
      <ErrorHandlingStep
        errorRows={values.errorRows}
        formatErrors={values.formatErrors}
        onErrorRowsChange={(mode) => form.setFieldValue('errorRows', mode)}
        onFormatErrorsChange={(mode) =>
          form.setFieldValue('formatErrors', mode)
        }
      />
      <DownloadResultsStep
        onOutputCheckedChange={setOutputChecked}
        outputs={values.outputs}
      />
    </>
  )

  return (
    // The tabs' root wraps the shell without a box of its own, so the list can
    // sit in the header while the panels stay in the content.
    <Tabs.Root
      display='contents'
      lazyMount
      onValueChange={(details) =>
        setChoice((current) =>
          chooseResultsTab(current, details.value as BulkResultsTab)
        )
      }
      size='sm'
      unmountOnExit
      value={tab}
      variant='enclosed'
    >
      <AppShell
        actions={
          ready ? (
            // One switch for both outputs and the map. Compact, so the
            // header bar keeps its 48px height; an output that is not being
            // written can't be previewed.
            <Tabs.List padding={0.5}>
              {resultsTabs.map(({ icon, label, value }) => {
                const off = value !== 'map' && !values.outputs.includes(value)
                const trigger = (
                  <Tabs.Trigger
                    key={value}
                    height='7'
                    disabled={off}
                    paddingX={2.5}
                    value={value}
                  >
                    {/* Text only on phones, so the tabs fit beside the title. */}
                    <Span display='contents' hideBelow='sm'>
                      {icon}
                    </Span>
                    {label}
                  </Tabs.Trigger>
                )

                // A disabled tab takes no pointer events, so its tooltip
                // hangs on a wrapper.
                return off ? (
                  <Tooltip
                    key={value}
                    content={`Turn on ${label} under Download file types to view it.`}
                  >
                    <Span display='inline-flex'>{trigger}</Span>
                  </Tooltip>
                ) : (
                  trigger
                )
              })}
            </Tabs.List>
          ) : null
        }
        description={description}
        fill
        rail={
          values.file && wide ? (
            <SettingsRail {...actions}>{settings}</SettingsRail>
          ) : undefined
        }
        railPlacement='start'
        stickyHeader
        title={title}
        toolbar={
          values.file ? (
            <>
              <FileTag
                file={values.file}
                inputCount={inputCount}
                onRemove={() => void handleSelectedFile(null)}
              />
              <ChangeFileButton {...selection} />
            </>
          ) : null
        }
        user={user}
      >
        {/* The results fill the content edge to edge; the upload is inset.
            A column, so the results stretch to the shell's height. */}
        <Flex
          flexDirection='column'
          flex={1}
          height={{ lg: 'full' }}
          paddingTop={ready ? 0 : { base: 5, md: 6 }}
          paddingBottom={ready ? 0 : { base: 4, md: 6 }}
          css={{
            '--bulk-actions-height': `${barBelowResults ? barHeight : 0}px`
          }}
          paddingX={ready ? 0 : { base: 4, md: 6 }}
        >
          {/* The live sample shows until a conversion finishes. */}
          {ready && !view.results ? (
            <PreviewingNotice changed={view.parametersChanged} />
          ) : null}
          <WorkbenchCenter
            file={values.file}
            fileError={error}
            headers={source?.status === 'ready' ? source.headers : []}
            isInspecting={isInspecting}
            onSelectAllFormats={() =>
              form.setFieldValue(
                'formatSelections',
                allFormatSelections(formatOptions)
              )
            }
            onShowTab={(next) =>
              setChoice((current) => chooseResultsTab(current, next))
            }
            options={options}
            outputs={values.outputs}
            preview={preview}
            tab={tab}
            view={view}
            {...selection}
          />
        </Flex>
        {barBelowResults ? (
          <>
            <SettingsDrawer onOpenChange={setSettingsOpen} open={settingsOpen}>
              {settings}
            </SettingsDrawer>
            <RailActions
              ref={measureBar}
              {...actions}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </>
        ) : null}
      </AppShell>
    </Tabs.Root>
  )
}
