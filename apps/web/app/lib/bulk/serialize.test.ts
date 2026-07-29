import { describe, expect, it } from 'vitest'

import { toCsv, toGeoJson, uniqueColumnName } from './serialize'
import type { OutputRow } from './types'

const okRow: OutputRow = {
  original: { name: 'Giza', location: '29.9792 31.1342' },
  interpretation: 'yx',
  status: 'ok',
  error: '',
  formats: { DD: '29.979200, 31.134200' },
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
  it('writes original columns then the generated ones', () => {
    const csv = toCsv([okRow], ['name', 'location'], ['DD'])
    const [header] = csv.split('\n')

    expect(header).toBe('name,location,interpretation,status,error,DD')
  })

  it('quotes values containing commas and quotes', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza, Egypt', location: 'he said "hi"' }
    }
    const csv = toCsv([row], ['name', 'location'], ['DD'])

    expect(csv).toContain('"Giza, Egypt"')
    expect(csv).toContain('"he said ""hi"""')
  })

  it('leaves format cells empty on error rows without dropping the row', () => {
    const csv = toCsv([errorRow], ['name', 'location'], ['DD'])
    const lines = csv.trim().split('\n')

    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe('Bad,nope,n/a,error,INVALID_FORMAT,')
  })

  it('renames a generated column that collides with a user column', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'existing' }
    }
    const csv = toCsv([row], ['name', 'status'], ['DD'])
    const [header, first] = csv.trim().split('\n')

    expect(header).toBe('name,status,interpretation,status_1,error,DD')
    // The user's own status value survives.
    expect(first).toBe('Giza,existing,yx,ok,,"29.979200, 31.134200"')
  })
})

describe('toGeoJson', () => {
  it('builds point features with formats and metadata as properties', () => {
    const collection = toGeoJson([okRow], ['DD'])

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
      DD: '29.979200, 31.134200'
    })
  })

  it('keeps error rows as null-geometry features so nothing is lost', () => {
    const collection = toGeoJson([errorRow], ['DD'])

    expect(collection.features).toHaveLength(1)
    expect(collection.features[0].geometry).toBeNull()
    expect(collection.features[0].properties).toMatchObject({
      status: 'error',
      error: 'INVALID_FORMAT'
    })
  })

  it('renames a generated column that collides with a user column in GeoJSON', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'city_status' }
    }
    const collection = toGeoJson([row], ['DD'])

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
      original: { name: 'Giza', DD: 'user_dd_value' }
    }
    const collection = toGeoJson([row], ['DD'])

    // User's DD should survive, generated DD becomes DD_1
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      DD: 'user_dd_value',
      DD_1: '29.979200, 31.134200'
    })
  })

  it('handles chain collisions in GeoJSON properties', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'existing', status_1: 'also_existing' }
    }
    const collection = toGeoJson([row], ['DD'])

    // User's status and status_1 survive, generated status becomes status_2
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      status: 'existing',
      status_1: 'also_existing',
      status_2: 'ok'
    })
  })
})
