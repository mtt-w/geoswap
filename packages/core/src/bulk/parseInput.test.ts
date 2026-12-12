import { describe, expect, it } from 'vitest'

import {
  inputTableRecordCount,
  mapInputTable,
  parseInput,
  readInputTable,
  sliceInputTable
} from './parseInput'
import { BulkError } from './types'

const csv = (body: string) =>
  parseInput(body, {
    fileType: 'csv',
    csvMapping: { type: 'single', coordinateColumn: 'location' }
  })

const codeOf = (run: () => unknown) => {
  try {
    run()
    return null
  } catch (error) {
    return error instanceof BulkError ? error.code : null
  }
}

const messageOf = (run: () => unknown) => {
  try {
    run()
    return null
  } catch (error) {
    return error instanceof BulkError ? error.message : null
  }
}

describe('parseInput — CSV', () => {
  it('reads the named coordinate column and keeps the other columns', () => {
    const result = csv('name,location\nGiza,29.9792 31.1342\n')

    expect(result.headers).toEqual(['name', 'location'])
    expect(result.rows).toEqual([
      {
        original: { name: 'Giza', location: '29.9792 31.1342' },
        coordinate: '29.9792 31.1342'
      }
    ])
  })

  it('handles quoted fields containing commas', () => {
    const result = csv('name,location\n"Giza, Egypt",29.9792 31.1342\n')

    expect(result.rows[0].original.name).toBe('Giza, Egypt')
  })

  it('preserves quoted multiline fields and escaped quotes', () => {
    const result = csv('name,location\n"Giza,\n""Egypt""",29.9792 31.1342\n')

    expect(result.rows[0].original.name).toBe('Giza,\n"Egypt"')
    expect(result.rows[0].coordinate).toBe('29.9792 31.1342')
  })

  it('accepts single-column CSV despite a delimiter auto-detection warning', () => {
    const result = csv('location\n29.9792 31.1342\n40.446 -79.982\n')

    expect(result.headers).toEqual(['location'])
    expect(result.rows.map((row) => row.coordinate)).toEqual([
      '29.9792 31.1342',
      '40.446 -79.982'
    ])
  })

  it.each([
    ['extra fields', 'name,location\nGiza,29.9792 31.1342,discarded value\n'],
    ['missing fields', 'name,location,note\nGiza,29.9792 31.1342\n'],
    ['unterminated quotes', 'name,location\n"Giza,29.9792 31.1342\n'],
    ['malformed quotes', 'name,location\n"Giza"oops,29.9792 31.1342\n']
  ])('rejects CSV with %s instead of returning partial data', (_, body) => {
    expect(() => csv(body)).toThrow(BulkError)
    expect(codeOf(() => csv(body))).toBe('invalid_csv')
  })

  it('identifies the data row with a mismatched field count', () => {
    const body =
      'name,location\nGiza,29.9792 31.1342\nBad,40.446 -79.982,discarded value\n'

    expect(() => csv(body)).toThrow(
      'CSV data row 2: Too many fields: expected 2 fields but parsed 3'
    )
  })

  it('rejects extra fields with separate coordinate mappings too', () => {
    expect(() =>
      parseInput('latitude,longitude\n29.9792,31.1342,discarded value\n', {
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude'
        }
      })
    ).toThrow('CSV data row 1: Too many fields: expected 2 fields but parsed 3')
  })

  it('handles CRLF line endings and a UTF-8 BOM', () => {
    const result = csv('﻿name,location\r\nGiza,29.9792 31.1342\r\n')

    expect(result.headers).toEqual(['name', 'location'])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].original.name).toBe('Giza')
  })

  it('auto-detects a semicolon delimiter', () => {
    const result = csv('name;location\nGiza;29.9792 31.1342\n')

    expect(result.rows[0].coordinate).toBe('29.9792 31.1342')
  })

  it('throws column_not_found when the coordinate column is absent', () => {
    expect(() => csv('name,place\nGiza,Egypt\n')).toThrow(BulkError)
    expect(codeOf(() => csv('name,place\nGiza,Egypt\n'))).toBe(
      'column_not_found'
    )
  })

  it('throws empty_file when there are no data rows', () => {
    expect(() => csv('name,location\n')).toThrow(BulkError)
    expect(codeOf(() => csv('name,location\n'))).toBe('empty_file')
  })

  it('keeps the code out of the human-readable message', () => {
    const message = messageOf(() => csv('name,place\nGiza,Egypt\n'))

    expect(message).not.toBeNull()
    expect(message).not.toMatch(/column_not_found/)
    expect(message).toContain('location')
  })

  it('builds an unambiguous coordinate from separate latitude and longitude columns', () => {
    const result = parseInput(
      'name,latitude,longitude\nGiza,29.9792,31.1342\n',
      {
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude'
        }
      }
    )

    expect(result.rows[0]).toEqual({
      original: {
        name: 'Giza',
        latitude: '29.9792',
        longitude: '31.1342'
      },
      coordinate: '{"type":"Point","coordinates":[31.1342,29.9792]}',
      fixedInterpretation: 'n/a'
    })
  })

  it('includes an optional altitude column in separate-column coordinates', () => {
    const result = parseInput(
      'latitude,longitude,elevation\n29.9792,31.1342,125.5\n',
      {
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude',
          altitudeColumn: 'elevation'
        }
      }
    )

    expect(JSON.parse(result.rows[0].coordinate)).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792, 125.5]
    })
  })

  it('allows an altitude column to be empty on individual rows', () => {
    const result = parseInput(
      'latitude,longitude,elevation\n29.9792,31.1342,\n',
      {
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude',
          altitudeColumn: 'elevation'
        }
      }
    )

    expect(JSON.parse(result.rows[0].coordinate)).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792]
    })
    expect(result.rows[0].inputError).toBeUndefined()
  })

  it('records human-readable row errors for invalid separate columns', () => {
    const result = parseInput(
      'latitude,longitude,elevation\nnorth,31.1342,high\n91,31.1342,10\n',
      {
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude',
          altitudeColumn: 'elevation'
        }
      }
    )

    expect(result.rows[0].inputError).toBe(
      'Latitude column "latitude" must contain a decimal number.'
    )
    expect(result.rows[1].inputError).toBe(
      'Latitude 91 is outside the valid range of -90 to 90.'
    )
  })
})

describe('parseInput — GeoJSON', () => {
  const geojson = (body: string) => parseInput(body, { fileType: 'geojson' })

  it('reads geometry and flattens properties into original columns', () => {
    const result = geojson(
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
            properties: { name: 'Giza', site_id: 'A-1' }
          }
        ]
      })
    )

    expect(result.headers).toEqual(['name', 'site_id'])
    expect(result.rows[0].original).toEqual({ name: 'Giza', site_id: 'A-1' })
    expect(JSON.parse(result.rows[0].coordinate)).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792]
    })
    expect(result.rows[0].fixedInterpretation).toBe('xy')
  })

  it('preserves GeoJSON property types and nested values', () => {
    const result = geojson(
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
            properties: {
              count: 3,
              active: true,
              metadata: { source: 'survey' }
            }
          }
        ]
      })
    )

    expect(result.rows[0].original).toEqual({
      count: 3,
      active: true,
      metadata: { source: 'survey' }
    })
  })

  it('throws empty_file for a FeatureCollection with no features', () => {
    const body = JSON.stringify({ type: 'FeatureCollection', features: [] })

    expect(() => geojson(body)).toThrow(BulkError)
    expect(codeOf(() => geojson(body))).toBe('empty_file')
  })

  it('throws invalid_geojson for malformed JSON', () => {
    expect(() => geojson('{ not json')).toThrow(BulkError)
    expect(codeOf(() => geojson('{ not json'))).toBe('invalid_geojson')
  })

  it('throws invalid_geojson when a feature has no point geometry', () => {
    const body = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: null, properties: { name: 'Giza' } }
      ]
    })

    expect(() => geojson(body)).toThrow(BulkError)
    expect(codeOf(() => geojson(body))).toBe('invalid_geojson')
  })

  it('throws invalid_geojson for a non-FeatureCollection object', () => {
    const body = JSON.stringify({
      type: 'GeometryCollection',
      geometries: []
    })

    expect(codeOf(() => geojson(body))).toBe('invalid_geojson')
  })

  it('throws invalid_geojson for malformed feature entries and properties', () => {
    const invalidFeature = JSON.stringify({
      type: 'FeatureCollection',
      features: [null]
    })
    const invalidProperties = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
          properties: 'not-an-object'
        }
      ]
    })

    expect(codeOf(() => geojson(invalidFeature))).toBe('invalid_geojson')
    expect(codeOf(() => geojson(invalidProperties))).toBe('invalid_geojson')
  })
})

describe('parseInput — TXT', () => {
  const txt = (body: string) => parseInput(body, { fileType: 'txt' })

  it('reads one coordinate per line with no header row', () => {
    const parsed = txt('40.7128, -74.0060\r\n\n  17T NE 86328 77758  \n')

    expect(parsed.headers).toEqual(['coordinate'])
    expect(parsed.rows).toEqual([
      {
        original: { coordinate: '40.7128, -74.0060' },
        coordinate: '40.7128, -74.0060'
      },
      {
        original: { coordinate: '17T NE 86328 77758' },
        coordinate: '17T NE 86328 77758'
      }
    ])
  })

  it('does not require a CSV mapping', () => {
    expect(txt('29.9792 31.1342').rows).toHaveLength(1)
  })

  it('throws empty_file when there are no coordinates', () => {
    expect(codeOf(() => txt('\n  \n'))).toBe('empty_file')
  })
})

describe('input tables', () => {
  const body =
    'name,location,lat,lng\nA,29.97 31.13,29.97,31.13\nB,nope,bad,1\nC,1 2,1,2\n'
  const single = { type: 'single', coordinateColumn: 'location' } as const
  const separate = {
    type: 'separate',
    latitudeColumn: 'lat',
    longitudeColumn: 'lng'
  } as const

  it('maps a read CSV exactly as parseInput does', () => {
    const table = readInputTable(body, 'csv')

    for (const csvMapping of [single, separate]) {
      expect(mapInputTable(table, csvMapping)).toEqual(
        parseInput(body, { fileType: 'csv', csvMapping })
      )
    }
  })

  it('maps a slice as the first rows of the whole file', () => {
    const table = readInputTable(body, 'csv')
    const slice = sliceInputTable(table, 2)

    expect(inputTableRecordCount(table)).toBe(3)
    expect(inputTableRecordCount(slice)).toBe(2)
    expect(mapInputTable(slice, separate)).toEqual({
      headers: ['name', 'location', 'lat', 'lng'],
      rows: mapInputTable(table, separate).rows.slice(0, 2)
    })
  })

  it('slices TXT and GeoJSON rows without copying them', () => {
    const table = readInputTable('1 2\n3 4\n5 6', 'txt')
    const slice = sliceInputTable(table, 2)

    expect(mapInputTable(slice).rows).toHaveLength(2)
    expect(mapInputTable(slice).rows[0]).toBe(mapInputTable(table).rows[0])
  })

  it('keeps request-level errors in the same stages', () => {
    expect(codeOf(() => readInputTable('a,b\n"open', 'csv'))).toBe(
      'invalid_csv'
    )
    expect(
      codeOf(() =>
        mapInputTable(readInputTable(body, 'csv'), {
          type: 'single',
          coordinateColumn: 'missing'
        })
      )
    ).toBe('column_not_found')
    expect(
      codeOf(() =>
        mapInputTable(readInputTable('name,location\n', 'csv'), single)
      )
    ).toBe('empty_file')
    expect(codeOf(() => mapInputTable(readInputTable(body, 'csv')))).toBe(
      'column_not_found'
    )
    // A missing mapping still wins over a malformed CSV in parseInput.
    expect(codeOf(() => parseInput('a,b\n"open', { fileType: 'csv' }))).toBe(
      'column_not_found'
    )
  })
})
