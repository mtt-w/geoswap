import { describe, expect, it } from 'vitest'

import { crsDefinitions } from './crsDefinitions'
import { crsReferencePoints } from './crsReferencePoints'
import { crsShortName, findCrs, isInCrsBounds } from './index'
import { toProjected } from './toProjected'
import type { CrsDefinition } from './types'

const crs = (code: number) => {
  const definition = findCrs(code)
  if (!definition) throw new Error(`EPSG:${code} is not curated`)
  return definition
}

const projected = (lat: number, lng: number, definition: CrsDefinition) => {
  const result = toProjected(lat, lng, definition)
  if (result.status !== 'projected') {
    throw new Error(`Expected EPSG:${definition.code} to project`)
  }
  return result
}

// Metres in a system's own units.
const inUnits = (metres: number, { units }: CrsDefinition) =>
  units === 'ftUS'
    ? metres / (1200 / 3937)
    : units === 'ft'
      ? metres / 0.3048
      : metres

describe('crsDefinitions', () => {
  it('lists each system once, with a reference point', () => {
    const codes = crsDefinitions.map(({ code }) => code)

    expect(new Set(codes).size).toBe(codes.length)
    expect(crsReferencePoints.map(({ code }) => code)).toEqual(codes)
  })

  it('puts every reference point inside its system’s area', () => {
    for (const { code, lat, lng } of crsReferencePoints) {
      expect(isInCrsBounds(crs(code), lat, lng), `EPSG:${code}`).toBe(true)
    }
  })
})

describe('toProjected', () => {
  // PROJ with the same definitions: proj4js has to agree to the millimetre.
  it.each(crsReferencePoints)(
    'matches PROJ for EPSG:$code',
    ({ code, lat, lng, expected }) => {
      const { x, y } = projected(lat, lng, crs(code))

      expect(x).toBeCloseTo(expected.x, 2)
      expect(y).toBeCloseTo(expected.y, 2)
    }
  )

  // PROJ's best transform uses grid files proj4js can't read, so the
  // Helmert shift may differ from it, but not by more than EPSG says.
  it.each(crsReferencePoints)(
    'is within the datum shift’s accuracy of PROJ’s best for EPSG:$code',
    ({ code, lat, lng, best }) => {
      const definition = crs(code)
      const { x, y } = projected(lat, lng, definition)
      const tolerance = inUnits(definition.accuracy ?? 5, definition) + 0.01

      expect(Math.hypot(x - best.x, y - best.y)).toBeLessThanOrEqual(tolerance)
    }
  )

  it('projects a known point into British National Grid', () => {
    // Big Ben. Ordnance Survey's OSTN15 grid puts it at 530266.35,
    // 179643.71; the Helmert shift lands about 1.7 m east of that.
    const { x, y } = projected(51.500729, -0.124625, crs(27700))

    expect(x).toBeCloseTo(530268.08, 2)
    expect(y).toBeCloseTo(179643.9, 2)
    expect(Math.hypot(x - 530266.35, y - 179643.71)).toBeLessThan(2)
  })

  it('formats easting and northing to the requested precision', () => {
    const webMercator = crs(3857)

    expect(toProjected(0, 0, webMercator)).toMatchObject({ value: '0, 0' })
    expect(
      toProjected(51.5, -0.12, webMercator, { precision: 1, padDecimals: true })
    ).toMatchObject({ value: '-13358.3, 6710219.1' })
    expect(
      toProjected(51.5, -0.12, webMercator, { precision: 0 })
    ).toMatchObject({ value: '-13358, 6710219' })
  })

  it('reports points outside the system’s area', () => {
    // Giza, Egypt, is nowhere near Great Britain.
    expect(toProjected(29.979, 31.134, crs(27700))).toEqual({
      status: 'outside'
    })
    // Web Mercator stops short of the poles.
    expect(toProjected(89, 0, crs(3857))).toEqual({ status: 'outside' })
  })
})

describe('isInCrsBounds', () => {
  it('handles areas that cross the antimeridian', () => {
    const alaska = crs(3338)

    expect(alaska.bounds[0]).toBeGreaterThan(alaska.bounds[2])
    expect(isInCrsBounds(alaska, 52, 175)).toBe(true)
    expect(isInCrsBounds(alaska, 61.2, -149.9)).toBe(true)
    expect(isInCrsBounds(alaska, 61.2, 0)).toBe(false)
  })
})

describe('crsShortName', () => {
  it('drops the datum from the name', () => {
    expect(crsShortName(crs(27700))).toBe('British National Grid')
    expect(crsShortName(crs(3006))).toBe('SWEREF99 TM')
  })

  it('keeps the datum where two systems would share a name', () => {
    expect(crsShortName(crs(28355))).toBe('GDA94 / MGA zone 55')
    expect(crsShortName(crs(7855))).toBe('GDA2020 / MGA zone 55')
    expect(crsShortName(crs(25832))).toBe('ETRS89 / UTM zone 32N')
    expect(crsShortName(crs(26332))).toBe('Minna / UTM zone 32N')
  })

  it('gives every curated system its own name', () => {
    const names = crsDefinitions.map(crsShortName)

    expect(new Set(names).size).toBe(names.length)
  })
})
