import { useEffect, useMemo, useReducer, useRef } from 'react'
import { isBulkAbortError } from '@/lib/bulk/bulkWorkerClient'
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
  syncBulkFormatSelections,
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
 * The bulk workbench: the parameter form, the live sample preview, and the
 * full browser conversion (in a Web Worker) with its downloads.
 */
export function useBulkWorkbench(
  formatOptions: BulkFormatOption[],
  defaults?: BulkFormDefaults
) {
  const [state, dispatch] = useReducer(
    bulkConversionReducer<BulkWorkbenchResults>,
    initialBulkConversionState
  )
  const abortRef = useRef<AbortController | null>(null)

  const convert = async (request: BulkConvertRequest) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const fingerprint = bulkConversionFingerprint(request)

    dispatch({ type: 'convert-started', fingerprint })

    try {
      const results = await runBulkConversion(
        request,
        undefined,
        controller.signal
      )
      if (controller.signal.aborted) return
      dispatch({ type: 'convert-succeeded', fingerprint, results })
    } catch (caught) {
      if (controller.signal.aborted || isBulkAbortError(caught)) return
      dispatch({
        type: 'convert-failed',
        fingerprint,
        error: caught instanceof Error ? caught.message : 'Conversion failed.'
      })
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }

  const bulkForm = useBulkConversionForm(formatOptions, convert, defaults)
  const { form, inspection, source } = bulkForm
  const values = useStore(form.store, (formState) => formState.values)
  const fileType = inspection?.fileType

  const prevDefaultsRef = useRef<BulkFormDefaults | undefined>(defaults)

  // Keep Bulk conversion settings synced whenever Preferences change.
  useEffect(() => {
    const prev = prevDefaultsRef.current
    prevDefaultsRef.current = defaults
    if (!defaults) return

    if (defaults.order !== undefined && defaults.order !== prev?.order) {
      form.setFieldValue('order', defaults.order, { dontUpdateMeta: true })
    }

    if (
      defaults.precision !== undefined &&
      defaults.precision !== prev?.precision
    ) {
      form.setFieldValue('precision', defaults.precision, {
        dontUpdateMeta: true
      })
    }

    if (
      defaults.padDecimals !== undefined &&
      defaults.padDecimals !== prev?.padDecimals
    ) {
      form.setFieldValue('padDecimals', defaults.padDecimals, {
        dontUpdateMeta: true
      })
    }

    const nextOutputFormats = defaults.outputFormats
    if (nextOutputFormats && nextOutputFormats !== prev?.outputFormats) {
      form.setFieldValue(
        'formatSelections',
        (current) =>
          syncBulkFormatSelections(
            current,
            formatOptions,
            nextOutputFormats,
            prev?.outputFormats
          ),
        { dontUpdateMeta: true }
      )
    }
  }, [defaults, form, formatOptions])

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
    abortRef.current?.abort()
    abortRef.current = null
    dispatch({ type: 'reset' })
  }, [values.file])

  useEffect(() => () => abortRef.current?.abort(), [])

  const view = selectBulkConversion(state, fingerprint)

  const download = (output: BulkOutputFormat) => {
    const blob = view.results?.downloads[output]

    if (!view.canDownload || !blob || !values.file) return

    downloadBlob(blob, bulkDownloadName(values.file.name, output))
  }

  return { ...bulkForm, download, options, preview, values, view }
}
