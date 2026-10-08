import { useRef, useState } from 'react'
import { toaster } from '@/components/ui'
import {
  bulkOutputFormats,
  coordinateOutputOrders,
  isOrderedPairFormat,
  type BulkOutputFormat,
  type CoordinateOutputOrder
} from '@/lib/bulk/constants'
import type { CsvCoordinateMapping } from '@/lib/bulk/types'
import { useForm } from '@tanstack/react-form'

import {
  bulkDownloadName,
  inspectBulkFile,
  recommendedCoordinateColumn,
  recommendedSeparateColumns,
  type BulkFileInspection
} from './bulkFile'
import {
  defaultBulkFormValues,
  selectedBulkFormats,
  validateBulkForm,
  type BulkFormatOption
} from './bulkFormTypes'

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

export function useBulkConversionForm(formatOptions: BulkFormatOption[]) {
  const inspectionId = useRef(0)
  const [inspection, setInspection] = useState<BulkFileInspection | null>(null)
  const [error, setError] = useState('')
  const [isInspecting, setIsInspecting] = useState(false)

  const form = useForm({
    defaultValues: defaultBulkFormValues(formatOptions),
    validators: {
      onMount: ({ value }) => validateBulkForm(value),
      onChange: ({ value }) => validateBulkForm(value)
    },
    onSubmit: async ({ value }) => {
      if (!value.file || !inspection) return

      setError('')

      const completed: BulkOutputFormat[] = []
      const formats = selectedBulkFormats(formatOptions, value.formatSelections)

      try {
        for (const output of value.outputs) {
          const request = new FormData()
          request.set('file', value.file)
          request.set(
            'options',
            JSON.stringify({
              fileType: inspection.fileType,
              csvMapping:
                inspection.fileType === 'csv'
                  ? value.csvMappingType === 'single'
                    ? {
                        type: 'single',
                        coordinateColumn: value.coordinateColumn
                      }
                    : {
                        type: 'separate',
                        latitudeColumn: value.latitudeColumn,
                        longitudeColumn: value.longitudeColumn,
                        ...(value.altitudeColumn
                          ? { altitudeColumn: value.altitudeColumn }
                          : {})
                      }
                  : undefined,
              order: value.order,
              formats,
              precision: value.precision,
              padDecimals: value.padDecimals,
              errorRows: value.errorRows
            })
          )

          const response = await fetch(`/api/convert/bulk?output=${output}`, {
            method: 'POST',
            body: request
          })

          if (!response.ok) {
            const body = (await response.json().catch(() => null)) as {
              error?: { message?: string }
            } | null
            const message = body?.error?.message ?? 'Conversion failed.'

            throw new Error(
              completed.length > 0
                ? `${completed.map((item) => item.toUpperCase()).join(' and ')} downloaded, but ${output.toUpperCase()} failed: ${message}`
                : message
            )
          }

          downloadBlob(
            await response.blob(),
            bulkDownloadName(value.file.name, output)
          )
          completed.push(output)
        }

        toaster.create({
          type: 'success',
          title: 'Conversion complete',
          description: `${completed.map((item) => item.toUpperCase()).join(' and ')} ready to download.`
        })
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : 'Conversion failed.'
        )
      }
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
    setError('')
    setIsInspecting(true)

    try {
      const nextInspection = await inspectBulkFile(selected)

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
    setError,
    setFormatChecked,
    setOutputChecked,
    setOutputOrderChecked
  }
}
