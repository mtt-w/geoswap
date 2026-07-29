import { describe, expect, it } from 'vitest'

import { parseInput } from './parseInput'
import { BulkError } from './types'

const csv = (body: string) =>
  parseInput(body, { fileType: 'csv', coordinateColumn: 'location' })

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
    expect(() => csv('name,place\nGiza,Egypt\n')).toThrow(/column_not_found/)
  })

  it('throws empty_file when there are no data rows', () => {
    expect(() => csv('name,location\n')).toThrow(/empty_file/)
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
    // lat lng order, which is what parseUniversal reads unambiguously.
    expect(result.rows[0].coordinate).toBe('29.9792, 31.1342')
  })

  it('throws empty_file for a FeatureCollection with no features', () => {
    expect(() =>
      geojson(JSON.stringify({ type: 'FeatureCollection', features: [] }))
    ).toThrow(/empty_file/)
  })

  it('throws invalid_geojson for malformed JSON', () => {
    expect(() => geojson('{ not json')).toThrow(/invalid_geojson/)
  })

  it('throws invalid_geojson when a feature has no point geometry', () => {
    expect(() =>
      geojson(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', geometry: null, properties: { name: 'Giza' } }
          ]
        })
      )
    ).toThrow(/invalid_geojson/)
  })
})
