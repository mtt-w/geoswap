import { useRef, useState } from 'react'
import {
  bulkOutputFormats,
  coordinateOutputOrders,
  isOrderedPairFormat,
  type BulkOutputFormat,
  type CoordinateOutputOrder
} from '@/lib/bulk/constants'
import { readBulkSampleSource, type BulkSampleSource } from '@/lib/bulk/sample'
import type { CsvCoordinateMapping } from '@/lib/bulk/types'
import { useForm } from '@tanstack/react-form'

import {
  inspectBulkFile,
  recommendedCoordinateColumn,
  recommendedSeparateColumns,
  type BulkFileInspection
} from './bulkFile'
import {
  bulkRequestOptions,
  defaultBulkFormValues,
  validateBulkForm,
  type BulkFormatOption,
  type BulkFormDefaults
} from './bulkFormTypes'
import type { BulkConvertRequest } from './workbenchModel'

interface MappingValues {
  altitudeColumn: string
  coordinateColumn: string
  csvMappingType: CsvCoordinateMapping['type']
  latitudeColumn: string
  longitudeColumn: string
}

const emptyMappingValues: MappingValues = {
  altitudeColumn: '',
  coordinateColumn: '',
  csvMappingType: 'single',
  latitudeColumn: '',
  longitudeColumn: ''
}

export function useBulkConversionForm(
  formatOptions: BulkFormatOption[],
  onConvert: (request: BulkConvertRequest) => Promise<void>,
  defaults?: BulkFormDefaults
) {
  const inspectionId = useRef(0)
  const [inspection, setInspection] = useState<BulkFileInspection | null>(null)
  // The whole file, read once in the browser for the live sample preview.
  const [source, setSource] = useState<BulkSampleSource | null>(null)
  const [error, setError] = useState('')
  const [isInspecting, setIsInspecting] = useState(false)

  const form = useForm({
    defaultValues: defaultBulkFormValues(formatOptions, defaults),
    validators: {
      onMount: ({ value }) => validateBulkForm(value),
      onChange: ({ value }) => validateBulkForm(value)
    },
    onSubmit: async ({ value }) => {
      if (!value.file || !inspection || source?.status !== 'ready') return

      await onConvert({
        file: value.file,
        headers: source.headers,
        options: bulkRequestOptions(value, inspection.fileType, formatOptions),
        outputs: value.outputs
      })
    }
  })

  const setMappingValues = (mapping: MappingValues) => {
    const programmaticUpdate = {
      dontUpdateMeta: true,
      dontValidate: true
    }

    form.setFieldValue(
      'altitudeColumn',
      mapping.altitudeColumn,
      programmaticUpdate
    )
    form.setFieldValue(
      'coordinateColumn',
      mapping.coordinateColumn,
      programmaticUpdate
    )
    form.setFieldValue(
      'latitudeColumn',
      mapping.latitudeColumn,
      programmaticUpdate
    )
    form.setFieldValue(
      'longitudeColumn',
      mapping.longitudeColumn,
      programmaticUpdate
    )
    form.setFieldValue('csvMappingType', mapping.csvMappingType, {
      dontUpdateMeta: true
    })
  }

  const resetFile = (message = '') => {
    inspectionId.current += 1
    form.setFieldValue('file', null, {
      dontUpdateMeta: true,
      dontValidate: true
    })
    setMappingValues(emptyMappingValues)
    setInspection(null)
    setSource(null)
    setIsInspecting(false)
    setError(message)
  }

  const handleSelectedFile = async (selected: File | null) => {
    if (!selected) {
      resetFile()
      return
    }

    const currentInspection = inspectionId.current + 1
    inspectionId.current = currentInspection
    // File selection is a user interaction: mark it touched to clear the
    // initial onMount error before the detected mapping is validated.
    form.setFieldValue('file', selected, {
      dontValidate: true
    })
    setMappingValues(emptyMappingValues)
    setInspection(null)
    setSource(null)
    setError('')
    setIsInspecting(true)

    try {
      const nextInspection = await inspectBulkFile(selected)
      const nextSource = await readBulkSampleSource(
        selected,
        nextInspection.fileType
      )

      if (inspectionId.current !== currentInspection) return

      const recommendedColumns = recommendedSeparateColumns(
        nextInspection.headers
      )

      setMappingValues({
        altitudeColumn: recommendedColumns.altitudeColumn,
        coordinateColumn: recommendedCoordinateColumn(nextInspection.headers),
        csvMappingType:
          recommendedColumns.latitudeColumn &&
          recommendedColumns.longitudeColumn
            ? 'separate'
            : 'single',
        latitudeColumn: recommendedColumns.latitudeColumn,
        longitudeColumn: recommendedColumns.longitudeColumn
      })
      setInspection(nextInspection)
      setSource(nextSource)
    } catch (caught) {
      if (inspectionId.current !== currentInspection) return

      resetFile(
        caught instanceof Error ? caught.message : 'Could not read this file.'
      )
    } finally {
      if (inspectionId.current === currentInspection) {
        setIsInspecting(false)
      }
    }
  }

  const setFormatChecked = (format: string, checked: boolean) => {
    form.setFieldValue('formatSelections', (current) => {
      if (checked) {
        return {
          ...current,
          [format]: isOrderedPairFormat(format)
            ? [...coordinateOutputOrders]
            : null
        }
      }

      const next = { ...current }
      delete next[format]
      return next
    })
  }

  const setOutputOrderChecked = (
    format: string,
    outputOrder: CoordinateOutputOrder,
    checked: boolean
  ) => {
    if (!isOrderedPairFormat(format)) return

    form.setFieldValue('formatSelections', (current) => {
      const currentOrders = Array.isArray(current[format])
        ? current[format]
        : []
      const nextOrders = coordinateOutputOrders.filter((order) =>
        order === outputOrder ? checked : currentOrders.includes(order)
      )

      if (nextOrders.length === 0) {
        const next = { ...current }
        delete next[format]
        return next
      }

      return { ...current, [format]: nextOrders }
    })
  }

  const setOutputChecked = (output: BulkOutputFormat, checked: boolean) => {
    form.setFieldValue('outputs', (current) =>
      bulkOutputFormats.filter((value) =>
        value === output ? checked : current.includes(value)
      )
    )
  }

  return {
    error,
    form,
    handleSelectedFile,
    inspection,
    isInspecting,
    source,
    setError,
    setFormatChecked,
    setOutputChecked,
    setOutputOrderChecked
  }
}
