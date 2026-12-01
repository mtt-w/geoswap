import { describe, expect, it } from 'vitest'

import { toCsv, toGeoJson, uniqueColumnName } from './serialize'
import type { OutputRow } from './types'

const ddBoth = ['DD_YX', 'DD_XY']
const ddLatitudeFirst = ['DD_YX']
const ddLongitudeFirst = ['DD_XY']

const okRow: OutputRow = {
  original: { name: 'Giza', location: '29.9792 31.1342' },
  interpretation: 'yx',
  status: 'ok',
  error: '',
  formats: {
    'DD:yx': '29.979200, 31.134200',
    'DD:xy': '31.134200, 29.979200'
  },
  decimal: { lat: 29.9792, lng: 31.1342 }
}

const errorRow: OutputRow = {
  original: { name: 'Bad', location: 'nope' },
  interpretation: 'n/a',
  status: 'error',
  error: 'INVALID_FORMAT',
  formats: {}
}

describe('uniqueColumnName', () => {
  it('returns the base name when it is free', () => {
    expect(uniqueColumnName('status', ['name'])).toBe('status')
  })

  it('suffixes on collision', () => {
    expect(uniqueColumnName('status', ['status'])).toBe('status_1')
    expect(uniqueColumnName('status', ['status', 'status_1'])).toBe('status_2')
  })
})

describe('toCsv', () => {
  it('preserves the schema when no output rows remain', () => {
    const csv = toCsv([], ['name', 'location'], ddBoth)

    expect(csv.trim()).toBe(
      'name,location,latitude,longitude,interpretation,status,error,"DD - Latitude, Longitude","DD - Longitude, Latitude"'
    )
  })
  it('writes original columns then the generated ones', () => {
    const csv = toCsv([okRow], ['name', 'location'], ddBoth)
    const [header] = csv.split('\n')

    expect(header).toBe(
      'name,location,latitude,longitude,interpretation,status,error,"DD - Latitude, Longitude","DD - Longitude, Latitude"'
    )
    expect(csv).toContain(
      'Giza,29.9792 31.1342,29.9792,31.1342,yx,ok,,"29.979200, 31.134200","31.134200, 29.979200"'
    )
  })

  it('quotes values containing commas and quotes', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza, Egypt', location: 'he said "hi"' }
    }
    const csv = toCsv([row], ['name', 'location'], ddLatitudeFirst)

    expect(csv).toContain('"Giza, Egypt"')
    expect(csv).toContain('"he said ""hi"""')
  })

  it('leaves format cells empty on error rows without dropping the row', () => {
    const csv = toCsv([errorRow], ['name', 'location'], ddBoth)
    const lines = csv.trim().split('\n')

    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe('Bad,nope,,,n/a,error,INVALID_FORMAT,,')
  })

  it('renames a generated column that collides with a user column', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'existing' }
    }
    const csv = toCsv([row], ['name', 'status'], ddLatitudeFirst)
    const [header, first] = csv.trim().split('\n')

    expect(header).toBe(
      'name,status,latitude,longitude,interpretation,status_1,error,"DD - Latitude, Longitude"'
    )
    // The user's own status value survives.
    expect(first).toBe(
      'Giza,existing,29.9792,31.1342,yx,ok,,"29.979200, 31.134200"'
    )
  })

  it('protects user latitude and longitude columns from generated values', () => {
    const row: OutputRow = {
      ...okRow,
      original: {
        name: 'Giza',
        latitude: 'survey latitude',
        longitude: 'survey longitude'
      }
    }
    const csv = toCsv([row], ['name', 'latitude', 'longitude'], ddLatitudeFirst)
    const [header] = csv.trim().split('\n')

    expect(header).toBe(
      'name,latitude,longitude,latitude_1,longitude_1,interpretation,status,error,"DD - Latitude, Longitude"'
    )
  })

  it('protects a user column that collides with a format abbreviation', () => {
    const row: OutputRow = {
      ...okRow,
      original: {
        name: 'Giza',
        'DD - Latitude, Longitude': 'survey value'
      }
    }
    const csv = toCsv(
      [row],
      ['name', 'DD - Latitude, Longitude'],
      ddLatitudeFirst
    )
    const [header] = csv.trim().split('\n')

    expect(header).toBe(
      'name,"DD - Latitude, Longitude",latitude,longitude,interpretation,status,error,"DD - Latitude, Longitude_1"'
    )
  })

  it('only emits the selected output order for ordered pair formats', () => {
    const csv = toCsv([okRow], ['name', 'location'], ddLongitudeFirst)
    const [header] = csv.split('\n')

    expect(header).toContain('"DD - Longitude, Latitude"')
    expect(header).not.toContain('"DD - Latitude, Longitude"')
  })

  it('adds an altitude column only when a coordinate has an altitude', () => {
    expect(toCsv([okRow], ['name'], ddLatitudeFirst)).not.toContain('altitude')

    const csv = toCsv(
      [
        { ...okRow, decimal: { lat: 29.9792, lng: 31.1342, altitude: 250 } },
        okRow,
        errorRow
      ],
      ['name', 'altitude'],
      ddLatitudeFirst
    )
    const [header, withAltitude, withoutAltitude, error] = csv.split('\n')

    expect(header).toBe(
      'name,altitude,latitude,longitude,altitude_1,interpretation,status,error,"DD - Latitude, Longitude"'
    )
    expect(withAltitude).toContain(',29.9792,31.1342,250,yx,')
    expect(withoutAltitude).toContain(',29.9792,31.1342,,yx,')
    expect(error).toContain(',,,,n/a,error,')
  })

  it('applies precision and padding to dedicated decimal columns', () => {
    const csv = toCsv([okRow], ['name', 'location'], ddLatitudeFirst, {
      decimalPrecision: 3,
      padDecimals: true
    })

    expect(csv).toContain(
      'Giza,29.9792 31.1342,29.979,31.134,yx,ok,,"29.979200, 31.134200"'
    )
  })
})

describe('toGeoJson', () => {
  it('keeps altitude as the third geometry coordinate', () => {
    const collection = toGeoJson(
      [{ ...okRow, decimal: { lat: 29.9792, lng: 31.1342, altitude: 250 } }],
      ['name', 'location'],
      ddBoth
    )

    expect(collection.features[0].geometry).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792, 250]
    })
  })

  it('builds point features with formats and metadata as properties', () => {
    const collection = toGeoJson([okRow], ['name', 'location'], ddBoth)

    expect(collection.type).toBe('FeatureCollection')
    expect(collection.features).toHaveLength(1)
    expect(collection.features[0].geometry).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792]
    })
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      interpretation: 'yx',
      status: 'ok',
      'DD - Latitude, Longitude': '29.979200, 31.134200',
      'DD - Longitude, Latitude': '31.134200, 29.979200'
    })
  })

  it('leaves error rows out: a row with no point has no feature', () => {
    expect(
      toGeoJson([errorRow], ['name', 'location'], ddBoth).features
    ).toEqual([])
    expect(
      toGeoJson([errorRow, okRow, errorRow], ['name', 'location'], ddBoth)
        .features
    ).toHaveLength(1)
  })

  it('renames a generated column that collides with a user column in GeoJSON', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'city_status' }
    }
    const collection = toGeoJson([row], ['name', 'status'], ddLatitudeFirst)

    // User's status should survive, generated status becomes status_1
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      status: 'city_status',
      status_1: 'ok'
    })
  })

  it('renames a generated format that collides with a user column', () => {
    const row: OutputRow = {
      ...okRow,
      original: {
        name: 'Giza',
        'DD - Latitude, Longitude': 'user_dd_value'
      }
    }
    const collection = toGeoJson(
      [row],
      ['name', 'DD - Latitude, Longitude'],
      ddLatitudeFirst
    )

    // The user's property survives; the generated ordered property is suffixed.
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      'DD - Latitude, Longitude': 'user_dd_value',
      'DD - Latitude, Longitude_1': '29.979200, 31.134200'
    })
  })

  it('handles chain collisions in GeoJSON properties', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'existing', status_1: 'also_existing' }
    }
    const collection = toGeoJson(
      [row],
      ['name', 'status', 'status_1'],
      ddLatitudeFirst
    )

    // User's status and status_1 survive, generated status becomes status_2
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      status: 'existing',
      status_1: 'also_existing',
      status_2: 'ok'
    })
  })

  it('preserves original GeoJSON property types and nested values', () => {
    const row: OutputRow = {
      ...okRow,
      original: {
        name: 'Giza',
        count: 3,
        active: true,
        metadata: { source: 'survey' }
      }
    }
    const collection = toGeoJson(
      [row],
      ['name', 'count', 'active', 'metadata'],
      ddLatitudeFirst
    )

    expect(collection.features[0].properties).toMatchObject({
      count: 3,
      active: true,
      metadata: { source: 'survey' }
    })
  })
})
