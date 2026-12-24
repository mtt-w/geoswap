import { describe, expect, it } from 'vitest'

import { ROW_CAP } from './constants'
import { convertBulk } from './pipeline'
import { BulkError } from './types'

describe('convertBulk', () => {
  it('converts TXT lines with defaults and produces CSV and GeoJSON', () => {
    const result = convertBulk('40.446, -79.982\n51.5, -0.12', {
      fileType: 'txt',
      formats: ['DD_YX', 'MGRS']
    })

    expect(result.options).toEqual({
      fileType: 'txt',
      csvMapping: undefined,
      order: 'yx',
      precision: 'medium',
      padDecimals: false,
      errorRows: 'all',
      formats: ['DD_YX', 'MGRS']
    })
    expect(result.headers).toEqual(['coordinate'])
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]?.formats['DD:yx']).toBe('40.446, -79.982')
    expect(result.rows[0]?.formats.MGRS).toBeTruthy()

    const csv = result.toCsv()
    expect(csv).toContain(
      'coordinate,latitude,longitude,interpretation,status,error,"DD - Latitude, Longitude",MGRS'
    )
    expect(csv).toContain('40.446,-79.982,yx,ok')

    const geojson = result.toGeoJson()
    expect(geojson.type).toBe('FeatureCollection')
    expect(geojson.features).toHaveLength(2)
    expect(geojson.features[0]?.geometry.coordinates).toEqual([-79.982, 40.446])
  })

  it('keeps altitude and hemisphere in text and single-column CSV exports', () => {
    const lines = [
      '40;74;250m',
      '40,-74,250',
      '31d08m03.12s 29d58m45.84e',
      'N40,W74,250',
      '31d08m03.12S E 29d58m45.84',
      '40N74W',
      '(40;74;250ft)'
    ]
    const txt = convertBulk(lines.join('\n'), {
      fileType: 'txt',
      formats: ['WKT']
    })
    const csv = convertBulk(
      ['name,location', ...lines.map((line, i) => `${i},"${line}"`)].join('\n'),
      {
        fileType: 'csv',
        csvMapping: { type: 'single', coordinateColumn: 'location' },
        formats: ['WKT']
      }
    )
    for (const result of [txt, csv]) {
      expect(result.rows.at(-1)?.status).toBe('error')
      expect(
        result.toGeoJson().features.map((row) => row.geometry.coordinates)
      ).toEqual([
        [74, 40, 250],
        [-74, 40, 250],
        [29.9794, -31.1342],
        [-74, 40, 250],
        [29.9794, -31.1342],
        [-74, 40]
      ])
    }
  })

  it('converts CSV single-column and separate-column mappings', () => {
    const single = convertBulk('name,location\nGiza,29.9792 31.1342', {
      fileType: 'csv',
      csvMapping: { type: 'single', coordinateColumn: 'location' },
      formats: ['DD_YX', 'DD_XY']
    })
    expect(single.rows[0]?.formats).toEqual({
      'DD:yx': '29.9792, 31.1342',
      'DD:xy': '31.1342, 29.9792'
    })

    const separate = convertBulk('name,lat,lng,alt\nGiza,29.9792,31.1342,60', {
      fileType: 'csv',
      csvMapping: {
        type: 'separate',
        latitudeColumn: 'lat',
        longitudeColumn: 'lng',
        altitudeColumn: 'alt'
      },
      formats: ['WKT']
    })
    expect(separate.rows[0]?.decimal).toEqual({
      lat: 29.9792,
      lng: 31.1342,
      altitude: 60
    })
    expect(separate.rows[0]?.formats.WKT).toBe('POINT Z (31.1342 29.9792 60)')
    expect(separate.toCsv()).toContain('altitude')
  })

  it('converts GeoJSON FeatureCollection inputs preserving X,Y order', () => {
    const input = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
          properties: { name: 'Giza' }
        }
      ]
    })

    const result = convertBulk(input, {
      fileType: 'geojson',
      order: 'both',
      formats: ['DD_YX']
    })

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      interpretation: 'xy',
      status: 'ok',
      original: { name: 'Giza' }
    })
  })

  it('applies order and errorRows filtering options', () => {
    const text = '1.5 2.5\n120 45\nnot-a-coord'

    const all = convertBulk(text, {
      fileType: 'txt',
      order: 'both',
      formats: ['DD_YX'],
      errorRows: 'all'
    })
    const failedInputs = convertBulk(text, {
      fileType: 'txt',
      order: 'both',
      formats: ['DD_YX'],
      errorRows: 'failed-inputs'
    })
    const none = convertBulk(text, {
      fileType: 'txt',
      order: 'both',
      formats: ['DD_YX'],
      errorRows: 'none'
    })

    expect(all.rows).toHaveLength(6)
    expect(failedInputs.rows).toHaveLength(5)
    expect(none.rows).toHaveLength(3)
    expect(none.rows.every((row) => row.status === 'ok')).toBe(true)
  })

  it('leaves rowCap unlimited by default and enforces an explicit rowCap', () => {
    expect(() =>
      convertBulk('1 2\n3 4', {
        fileType: 'txt',
        formats: ['DD_YX']
      })
    ).not.toThrow()

    expect(() =>
      convertBulk(
        '1 2\n3 4',
        { fileType: 'txt', formats: ['DD_YX'] },
        { rowCap: 1 }
      )
    ).toThrow(BulkError)

    try {
      convertBulk(
        '1 2\n3 4',
        { fileType: 'txt', formats: ['DD_YX'] },
        { rowCap: 1 }
      )
    } catch (error) {
      expect(error).toBeInstanceOf(BulkError)
      expect((error as BulkError).code).toBe('row_cap_exceeded')
      expect((error as BulkError).detail).toEqual({ cap: 1, rows: 2 })
    }

    expect(() =>
      convertBulk(
        '1 2\n3 4',
        { fileType: 'txt', formats: ['DD_YX'] },
        { rowCap: ROW_CAP }
      )
    ).not.toThrow()
  })
})
