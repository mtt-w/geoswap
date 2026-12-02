import { useEffect, useMemo, useReducer } from 'react'
import type { BulkOutputFormat } from '@/lib/bulk/constants'
import {
  bulkConversionFingerprint,
  bulkConversionReducer,
  initialBulkConversionState,
  selectBulkConversion
} from '@/lib/bulk/conversionState'
import { createBulkSamplePreviewer } from '@/lib/bulk/sample'
import { useStore } from '@tanstack/react-form'

import { bulkDownloadName } from './bulkFile'
import {
  bulkRequestOptions,
  type BulkFormatOption,
  type BulkFormDefaults
} from './bulkFormTypes'
import { useBulkConversionForm } from './useBulkConversionForm'
import {
  runBulkConversion,
  type BulkConvertRequest,
  type BulkWorkbenchResults
} from './workbenchModel'

const downloadBlob = (blob: Blob, filename: string, revokeDelay = 1_000) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  link.hidden = true
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), revokeDelay)
}

/**
 * The bulk workbench: the parameter form, the live sample preview computed in
 * the browser, and the server-authorized full conversion with its downloads.
 */
export function useBulkWorkbench(
  formatOptions: BulkFormatOption[],
  defaults?: BulkFormDefaults
) {
  const [state, dispatch] = useReducer(
    bulkConversionReducer<BulkWorkbenchResults>,
    initialBulkConversionState
  )

  const convert = async (request: BulkConvertRequest) => {
    const fingerprint = bulkConversionFingerprint(request)

    dispatch({ type: 'convert-started', fingerprint })

    try {
      const results = await runBulkConversion(request)
      dispatch({ type: 'convert-succeeded', fingerprint, results })
    } catch (caught) {
      dispatch({
        type: 'convert-failed',
        fingerprint,
        error: caught instanceof Error ? caught.message : 'Conversion failed.'
      })
    }
  }

  const bulkForm = useBulkConversionForm(formatOptions, convert, defaults)
  const { inspection, source } = bulkForm
  const values = useStore(bulkForm.form.store, (formState) => formState.values)
  const fileType = inspection?.fileType

  // Only the values that change the converted output; outputs and the file do
  // not change the sample, so they are not dependencies here.
  // Keep these explicit memos: the compiler cannot preserve the narrower
  // dependencies of bulkRequestOptions, and preview identity controls focus.
  const options = useMemo(
    () =>
      fileType ? bulkRequestOptions(values, fileType, formatOptions) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- narrower on purpose, see above
    [
      fileType,
      formatOptions,
      values.altitudeColumn,
      values.coordinateColumn,
      values.csvMappingType,
      values.errorRows,
      values.formatErrors,
      values.formatSelections,
      values.latitudeColumn,
      values.longitudeColumn,
      values.order,
      values.padDecimals,
      values.precision
    ]
  )
  const previewer = useMemo(
    () => (source ? createBulkSamplePreviewer(source) : null),
    [source]
  )
  const preview = useMemo(
    () => (previewer && options ? previewer(options) : null),
    [previewer, options]
  )
  const fingerprint =
    values.file && options
      ? bulkConversionFingerprint({
          file: values.file,
          options,
          outputs: values.outputs
        })
      : ''

  useEffect(() => {
    dispatch({ type: 'parameters-changed', fingerprint })
  }, [fingerprint])

  // A new file starts over; this runs after the change above.
  useEffect(() => {
    dispatch({ type: 'reset' })
  }, [values.file])

  const view = selectBulkConversion(state, fingerprint)

  const download = (output: BulkOutputFormat) => {
    const blob = view.results?.downloads[output]

    if (!view.canDownload || !blob || !values.file) return

    downloadBlob(blob, bulkDownloadName(values.file.name, output))
  }

  return { ...bulkForm, download, options, preview, values, view }
}
