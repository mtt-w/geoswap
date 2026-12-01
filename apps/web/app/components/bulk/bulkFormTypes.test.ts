import { describe, expect, it } from 'vitest'

import {
  defaultBulkFormValues,
  selectedBulkFormats,
  validateBulkForm,
  type BulkFormatOption
} from './bulkFormTypes'

const formatOptions: BulkFormatOption[] = [
  { label: 'Decimal degrees', value: 'DD' },
  { label: 'UTM', value: 'UTM' }
]

describe('bulk form values', () => {
  it('starts with all formats, both DD orders, and CSV output selected', () => {
    const values = defaultBulkFormValues(formatOptions)

    expect(values.formatSelections).toEqual({
      DD: ['yx', 'xy'],
      UTM: null
    })
    expect(values.outputs).toEqual(['csv'])
    expect(values.precision).toBe('medium')
    expect(values.padDecimals).toBe(false)
    expect(values.errorRows).toBe('all')
  })

  it('starts precision and padding from the given defaults', () => {
    const values = defaultBulkFormValues(formatOptions, {
      precision: 'high',
      padDecimals: true
    })

    expect(values.precision).toBe('high')
    expect(values.padDecimals).toBe(true)
    expect(values.outputs).toEqual(['csv'])
  })

  it('builds ordered format tokens from form selections', () => {
    expect(
      selectedBulkFormats(formatOptions, {
        DD: ['xy'],
        UTM: null
      })
    ).toEqual(['DD_XY', 'UTM'])
  })

  it('validates conditional CSV mappings and selected outputs', () => {
    const values = {
      ...defaultBulkFormValues(formatOptions),
      file: new File(['x,y\n1,2\n'], 'coordinates.csv')
    }

    expect(validateBulkForm(values)).toBe('Choose the coordinate column.')
    expect(
      validateBulkForm({
        ...values,
        csvMappingType: 'separate',
        latitudeColumn: 'y',
        longitudeColumn: 'y'
      })
    ).toBe('Choose distinct latitude and longitude columns.')
    expect(
      validateBulkForm({
        ...values,
        coordinateColumn: 'coordinates',
        formatSelections: {}
      })
    ).toBe('Choose at least one output format.')
    expect(
      validateBulkForm({
        ...values,
        coordinateColumn: 'coordinates',
        outputs: []
      })
    ).toBe('Choose at least one download type.')
    expect(
      validateBulkForm({
        ...values,
        coordinateColumn: 'coordinates'
      })
    ).toBeUndefined()
  })

  it('does not require CSV mapping fields for GeoJSON', () => {
    const values = {
      ...defaultBulkFormValues(formatOptions),
      file: new File(
        ['{"type":"FeatureCollection","features":[]}'],
        'coordinates.geojson'
      )
    }

    expect(validateBulkForm(values)).toBeUndefined()
  })
})
