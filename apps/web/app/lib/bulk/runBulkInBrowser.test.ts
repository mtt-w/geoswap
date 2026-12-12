import { describe, expect, it } from 'vitest'

import { MAX_FILE_BYTES, ROW_CAP } from './constants'
import type { BulkOptions } from './options'
import { runBulkTextConversion } from './runBulkInBrowser'
import { BulkError } from './types'

const sampleCsv =
  'name,location\nGiza,29.9792 31.1342\nLondon,51.5074 -0.1278\n'

const csvOptions: BulkOptions = {
  fileType: 'csv',
  csvMapping: { type: 'single', coordinateColumn: 'location' },
  order: 'yx',
  formats: ['DD_YX', 'MGRS'],
  precision: 'medium',
  padDecimals: false,
  errorRows: 'all'
}

describe('runBulkTextConversion', () => {
  it('converts CSV only when only csv output is selected', () => {
    const { responses } = runBulkTextConversion({
      text: sampleCsv,
      options: csvOptions,
      outputs: ['csv']
    })

    expect(responses.csv).toContain(
      'name,location,latitude,longitude,interpretation,status,error'
    )
    expect(responses.csv).toContain('Giza')
    expect(responses.geojson).toBeUndefined()
  })

  it('converts GeoJSON only when only geojson output is selected', () => {
    const { responses } = runBulkTextConversion({
      text: sampleCsv,
      options: csvOptions,
      outputs: ['geojson']
    })

    expect(responses.csv).toBeUndefined()
    const collection = JSON.parse(responses.geojson ?? '')
    expect(collection.type).toBe('FeatureCollection')
    expect(collection.features).toHaveLength(2)
  })

  it('builds both CSV and GeoJSON from a single pass', () => {
    const { responses } = runBulkTextConversion({
      text: sampleCsv,
      options: csvOptions,
      outputs: ['csv', 'geojson']
    })

    expect(responses.csv).toBeTypeOf('string')
    expect(responses.geojson).toBeTypeOf('string')
    expect(JSON.parse(responses.geojson ?? '').features).toHaveLength(2)
  })

  it('rejects files over the byte limit before parsing', () => {
    expect(() =>
      runBulkTextConversion({
        text: sampleCsv,
        options: csvOptions,
        outputs: ['csv'],
        fileSize: MAX_FILE_BYTES + 1
      })
    ).toThrowError(BulkError)

    try {
      runBulkTextConversion({
        text: sampleCsv,
        options: csvOptions,
        outputs: ['csv'],
        fileSize: MAX_FILE_BYTES + 1
      })
    } catch (error) {
      expect((error as BulkError).code).toBe('file_too_large')
    }
  })

  it('enforces the row cap', () => {
    const tooManyLines = Array.from(
      { length: ROW_CAP + 1 },
      () => '29.9792, 31.1342'
    ).join('\n')

    try {
      runBulkTextConversion({
        text: tooManyLines,
        options: { ...csvOptions, fileType: 'txt', csvMapping: undefined },
        outputs: ['csv']
      })
      expect.unreachable('Expected row cap error')
    } catch (error) {
      expect(error).toBeInstanceOf(BulkError)
      expect((error as BulkError).code).toBe('row_cap_exceeded')
    }
  })

  it('rejects empty outputs and invalid options', () => {
    expect(() =>
      runBulkTextConversion({
        text: sampleCsv,
        options: csvOptions,
        outputs: []
      })
    ).toThrowError(BulkError)

    expect(() =>
      runBulkTextConversion({
        text: sampleCsv,
        options: { ...csvOptions, formats: [] },
        outputs: ['csv']
      })
    ).toThrowError(BulkError)
  })

  it('surfaces parse errors for malformed input', () => {
    expect(() =>
      runBulkTextConversion({
        text: '{"type":"FeatureCollection","features":[]}',
        options: { ...csvOptions, fileType: 'geojson', csvMapping: undefined },
        outputs: ['csv']
      })
    ).toThrowError(BulkError)
  })
})
