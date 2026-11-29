import { AppShell } from '@/components/app'
import type { AppUser } from '@/lib/appUser.server'
import { Box, Text } from '@chakra-ui/react'
import { useStore } from '@tanstack/react-form'

import {
  separateColumnsAreDistinct,
  type BulkFormatOption
} from './bulkFormTypes'
import { ConversionOptionsStep } from './conversionOptionsStep'
import { CoordinateMappingStep } from './coordinateMappingStep'
import { DownloadResultsStep } from './downloadResultsStep'
import { RailSection } from './railSection'
import { SettingsRail } from './settingsRail'
import { useBulkWorkbench } from './useBulkWorkbench'
import { WorkbenchCenter } from './workbenchCenter'

export type { BulkFormatOption } from './bulkFormTypes'

interface BulkWorkbenchProps {
  description: string
  formatOptions: BulkFormatOption[]
  title: string
  user?: AppUser
}

const rejectedFileMessage =
  'Choose a CSV, TXT, or GeoJSON file no larger than 10MB.'

// The bulk workbench: the upload, live sample preview, and full results fill
// the content; conversion settings and actions sit in the left-hand rail.
export const BulkWorkbench = ({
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
  } = useBulkWorkbench(formatOptions)
  const canSubmit = useStore(form.store, (state) => state.canSubmit)
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const inputCount = source?.status === 'ready' ? source.inputCount : undefined
  const selection = {
    onRejectedFile: () => setError(rejectedFileMessage),
    onSelectedFile: (selected: File | null) => void handleSelectedFile(selected)
  }

  const rail = (
    <SettingsRail
      canConvert={
        canSubmit &&
        inspection !== null &&
        !isInspecting &&
        preview?.status === 'ready'
      }
      fileLoaded={values.file !== null}
      inputCount={inputCount}
      isSubmitting={isSubmitting}
      onConvert={() => void form.handleSubmit()}
      onDownload={download}
      outputs={values.outputs}
      view={view}
    >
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
      ) : (
        <RailSection
          description='Choose where each record keeps its coordinates.'
          step={1}
          title='Map the coordinate data'
        >
          <Text color='fg.muted' fontSize='sm'>
            {isInspecting
              ? 'Reading the file…'
              : 'Upload a file to map its columns.'}
          </Text>
        </RailSection>
      )}
      <ConversionOptionsStep
        formatOptions={formatOptions}
        formatSelections={values.formatSelections}
        onFormatCheckedChange={setFormatChecked}
        onFormatSelectionsChange={(selections) =>
          form.setFieldValue('formatSelections', selections)
        }
        onOrderChange={(order) => form.setFieldValue('order', order)}
        onOutputOrderCheckedChange={setOutputOrderChecked}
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
      <DownloadResultsStep
        errorRows={values.errorRows}
        onErrorRowsChange={(mode) => form.setFieldValue('errorRows', mode)}
        onOutputCheckedChange={setOutputChecked}
        outputs={values.outputs}
      />
    </SettingsRail>
  )

  return (
    <AppShell
      description={description}
      fill
      rail={rail}
      railPlacement='start'
      title={title}
      user={user}
    >
      <Box
        height={{ lg: 'full' }}
        paddingTop={{ base: 5, md: 6 }}
        paddingBottom={{ base: 4, md: 6 }}
        paddingX={{ base: 4, md: 6 }}
      >
        <WorkbenchCenter
          description={description}
          file={values.file}
          fileError={error}
          headers={source?.status === 'ready' ? source.headers : []}
          inputCount={inputCount}
          isInspecting={isInspecting}
          options={options}
          outputs={values.outputs}
          preview={preview}
          view={view}
          {...selection}
        />
      </Box>
    </AppShell>
  )
}
