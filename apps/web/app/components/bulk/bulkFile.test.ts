import { describe, expect, it } from 'vitest'

import {
  bulkDownloadName,
  bulkInputFileType,
  inspectBulkFile,
  recommendedCoordinateColumn,
  recommendedSeparateColumns
} from './bulkFile'

describe('bulk file helpers', () => {
  it('recognizes supported input file extensions', () => {
    expect(bulkInputFileType('coordinates.csv')).toBe('csv')
    expect(bulkInputFileType('coordinates.TXT')).toBe('txt')
    expect(bulkInputFileType('points.geojson')).toBe('geojson')
    expect(bulkInputFileType('points.json')).toBe('geojson')
    expect(bulkInputFileType('points.kml')).toBeNull()
  })

  it('recommends explicit latitude, longitude, and altitude columns', () => {
    expect(
      recommendedSeparateColumns(['name', 'Latitude', 'Longitude', 'Elevation'])
    ).toEqual({
      latitudeColumn: 'Latitude',
      longitudeColumn: 'Longitude',
      altitudeColumn: 'Elevation'
    })

    expect(recommendedSeparateColumns(['name', 'location'])).toEqual({
      latitudeColumn: '',
      longitudeColumn: '',
      altitudeColumn: ''
    })
  })

  it('recommends X, Y, and Z columns by coordinate axis', () => {
    expect(recommendedSeparateColumns(['id', 'x', 'y', 'z'])).toEqual({
      latitudeColumn: 'y',
      longitudeColumn: 'x',
      altitudeColumn: 'z'
    })
  })

  it('prefers geographic column labels over coordinate axes', () => {
    expect(
      recommendedSeparateColumns([
        'x',
        'y',
        'z',
        'Latitude',
        'Longitude',
        'Altitude'
      ])
    ).toEqual({
      latitudeColumn: 'Latitude',
      longitudeColumn: 'Longitude',
      altitudeColumn: 'Altitude'
    })
  })

  it('recommends a likely coordinate column before falling back', () => {
    expect(recommendedCoordinateColumn(['name', 'location', 'notes'])).toBe(
      'location'
    )
    expect(recommendedCoordinateColumn(['name', 'coordinates'])).toBe(
      'coordinates'
    )
    expect(recommendedCoordinateColumn(['first', 'second'])).toBe('first')
  })

  it('sniffs CSV headers and sample rows with papaparse', async () => {
    const file = new File(
      ['name,"coordinate, pair"\nGiza,"29.9792, 31.1342"\n'],
      'coordinates.csv'
    )

    await expect(inspectBulkFile(file)).resolves.toEqual({
      fileType: 'csv',
      headers: ['name', 'coordinate, pair'],
      sampleRows: [{ name: 'Giza', 'coordinate, pair': '29.9792, 31.1342' }]
    })
  })

  it('reads a TXT file as one coordinate per line without a header', async () => {
    const file = new File(
      ['40.7128, -74.0060\n\n51.5074, -0.1278\n'],
      'coords.txt'
    )

    await expect(inspectBulkFile(file)).resolves.toEqual({
      fileType: 'txt',
      headers: ['coordinate'],
      sampleRows: [
        { coordinate: '40.7128, -74.0060' },
        { coordinate: '51.5074, -0.1278' }
      ]
    })
  })

  it('rejects an empty TXT file', async () => {
    await expect(
      inspectBulkFile(new File(['\n \n'], 'coords.txt'))
    ).rejects.toThrow('does not contain any coordinates')
  })

  it('does not reinterpret GeoJSON geometry on the client', async () => {
    const file = new File(
      ['{"type":"FeatureCollection","features":[]}'],
      'x.json'
    )

    await expect(inspectBulkFile(file)).resolves.toEqual({
      fileType: 'geojson',
      headers: [],
      sampleRows: []
    })
  })

  it('builds the download filename for each output', () => {
    expect(bulkDownloadName('survey.csv', 'csv')).toBe('survey-converted.csv')
    expect(bulkDownloadName('survey.geojson', 'geojson')).toBe(
      'survey-converted.geojson'
    )
  })
})
