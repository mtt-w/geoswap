import { Alert, Box, Button, Icon, Stack } from '@chakra-ui/react'
import { LuArrowDownToLine } from 'react-icons/lu'

import {
  separateColumnsAreDistinct,
  type BulkFormatOption
} from './bulkFormTypes'
import { ConversionOptionsStep } from './conversionOptionsStep'
import { CoordinateMappingStep } from './coordinateMappingStep'
import { DownloadResultsStep } from './downloadResultsStep'
import { UploadStep } from './uploadStep'
import { useBulkConversionForm } from './useBulkConversionForm'

export type { BulkFormatOption } from './bulkFormTypes'

interface BulkConversionFormProps {
  formatOptions: BulkFormatOption[]
}

export const BulkConversionForm = ({
  formatOptions
}: BulkConversionFormProps) => {
  const {
    error,
    form,
    handleSelectedFile,
    inspection,
    isInspecting,
    setError,
    setFormatChecked,
    setOutputChecked,
    setOutputOrderChecked
  } = useBulkConversionForm(formatOptions)

  return (
    <Box
      as='form'
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
    >
      <form.Subscribe
        selector={(state) =>
          [state.values, state.canSubmit, state.isSubmitting] as const
        }
      >
        {([values, canSubmit, isSubmitting]) => {
          const showSteps = values.file !== null && inspection !== null
          const canConvert =
            canSubmit && showSteps && !isInspecting && !isSubmitting

          return (
            <Stack gap={5}>
              <UploadStep
                error={error}
                file={values.file}
                isInspecting={isInspecting}
                onRejectedFile={() =>
                  setError(
                    'Choose a CSV, TXT, or GeoJSON file no larger than 10MB.'
                  )
                }
                onSelectedFile={(selected) => void handleSelectedFile(selected)}
              />

              {showSteps && inspection ? (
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
                  separateColumnsAreDistinct={separateColumnsAreDistinct(
                    values
                  )}
                />
              ) : null}

              {showSteps && inspection ? (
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
                    inspection.fileType === 'txt' ||
                    (inspection.fileType === 'csv' &&
                      values.csvMappingType === 'single')
                  }
                />
              ) : null}

              {showSteps ? (
                <DownloadResultsStep
                  errorRows={values.errorRows}
                  onErrorRowsChange={(mode) =>
                    form.setFieldValue('errorRows', mode)
                  }
                  onOutputCheckedChange={setOutputChecked}
                  outputs={values.outputs}
                />
              ) : null}

              {error ? (
                <Alert.Root status='error' variant='subtle'>
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>
                      This bulk conversion cannot be fulfilled
                    </Alert.Title>
                    <Alert.Description>{error}</Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              ) : null}

              <Button
                colorPalette='blue'
                disabled={!canConvert}
                loading={isSubmitting}
                loadingText='Converting…'
                size='lg'
                type='submit'
              >
                <Icon>
                  <LuArrowDownToLine />
                </Icon>
                Convert and download
              </Button>
            </Stack>
          )
        }}
      </form.Subscribe>
    </Box>
  )
}
