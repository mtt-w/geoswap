import { describe, expect, it } from 'vitest'

import {
  isPolarMgrs,
  latLngToPolarMgrs,
  latLngToUps,
  polarMgrsToUps,
  upsToLatLng
} from './ups'

// Reference points from PROJ 9.5.1 (EPSG:32661 and EPSG:32761) and PyGeodesy
// 26.11.11, which agree to 0.1 mm: the poles, just past 84°N and 80°S, and
// both sides of the 0° and 180° meridians that split A/B and Y/Z.
const referencePoints = [
  { lat: 90, lng: 0, ups: ['Z', 2000000, 2000000], mgrs: 'Z AH 00000 00000' },
  { lat: -90, lng: 0, ups: ['B', 2000000, 2000000], mgrs: 'B AN 00000 00000' },
  {
    lat: 84.0001,
    lng: 0.5,
    ups: ['Z', 2005818.1258, 1333308.8145],
    mgrs: 'Z AA 05818 33308'
  },
  {
    lat: -80.0001,
    lng: -0.5,
    ups: ['A', 1990287.89, 3112897.5757],
    mgrs: 'A ZZ 90287 12897'
  },
  {
    lat: 84.5,
    lng: 10,
    ups: ['Z', 2106113.1639, 1398202.3428],
    mgrs: 'Z BA 06113 98202'
  },
  {
    lat: 85,
    lng: -10,
    ups: ['Y', 1903545.8362, 1452981.2545],
    mgrs: 'Y ZB 03545 52981'
  },
  {
    lat: 88,
    lng: 0,
    ups: ['Z', 2000000, 1777930.7311],
    mgrs: 'Z AE 00000 77930'
  },
  {
    lat: 88,
    lng: -0.0001,
    ups: ['Y', 1999999.6124, 1777930.7311],
    mgrs: 'Y ZE 99999 77930'
  },
  {
    lat: 87.5,
    lng: 179.9,
    ups: ['Z', 2000484.5063, 2277601.3803],
    mgrs: 'Z AK 00484 77601'
  },
  {
    lat: 87.5,
    lng: -179.9,
    ups: ['Y', 1999515.4937, 2277601.3803],
    mgrs: 'Y ZK 99515 77601'
  },
  {
    lat: -81,
    lng: 45,
    ups: ['B', 2707948.8786, 2707948.8786],
    mgrs: 'B KV 07948 07948'
  },
  {
    lat: -81,
    lng: -45,
    ups: ['A', 1292051.1214, 2707948.8786],
    mgrs: 'A QV 92051 07948'
  },
  {
    lat: -85,
    lng: 179.9,
    ups: ['B', 2000969.4555, 1444543.4546],
    mgrs: 'B AG 00969 44543'
  },
  {
    lat: -85,
    lng: -179.9,
    ups: ['A', 1999030.5445, 1444543.4546],
    mgrs: 'A ZG 99030 44543'
  }
] as const

describe('UPS', () => {
  it.each(referencePoints)(
    'converts $lat, $lng to UPS $ups.0',
    ({ lat, lng, ups: [zone, easting, northing] }) => {
      const ups = latLngToUps(lat, lng)

      expect(ups.zone).toBe(zone)
      expect(ups.easting).toBeCloseTo(easting, 3)
      expect(ups.northing).toBeCloseTo(northing, 3)
    }
  )

  it.each(referencePoints)(
    'converts UPS $ups.0 back to $lat, $lng',
    ({ lat, lng, ups: [zone, easting, northing] }) => {
      const point = upsToLatLng({ zone, easting, northing })

      expect(point.lat).toBeCloseTo(lat, 8)
      if (Math.abs(lat) !== 90) {
        expect(point.lng).toBeCloseTo(lng, 8)
      }
    }
  )

  it('puts a pole at longitude 0', () => {
    expect(upsToLatLng({ zone: 'Y', easting: 2e6, northing: 2e6 })).toEqual({
      lat: 90,
      lng: 0
    })
    expect(upsToLatLng({ zone: 'A', easting: 2e6, northing: 2e6 })).toEqual({
      lat: -90,
      lng: 0
    })
  })

  it('rejects latitudes outside the polar caps', () => {
    expect(() => latLngToUps(60, 0)).toThrow(RangeError)
    expect(() => latLngToUps(-79, 0)).toThrow(RangeError)
  })
})

describe('Polar MGRS', () => {
  it.each(referencePoints)(
    'converts $lat, $lng to $mgrs',
    ({ lat, lng, mgrs }) => {
      expect(latLngToPolarMgrs(lat, lng, 10)).toBe(mgrs)
    }
  )

  it('truncates to the requested precision', () => {
    expect(latLngToPolarMgrs(85, -10, 2)).toBe('Y ZB 0 5')
    expect(latLngToPolarMgrs(85, -10, 6)).toBe('Y ZB 035 529')
  })

  it.each(referencePoints)(
    'reads $mgrs as the south-west corner of its square',
    ({ mgrs, ups: [zone, easting, northing] }) => {
      const ups = polarMgrsToUps(mgrs.replace(/\s/g, ''))

      expect(ups).toEqual({
        zone,
        easting: Math.floor(easting),
        northing: Math.floor(northing)
      })
    }
  )

  it('reads back every reference it writes across both caps', () => {
    for (const lat of [84.01, 86.3, 89.9, -80.01, -83.7, -89.9]) {
      for (let lng = -180; lng <= 180; lng += 7.5) {
        const mgrs = latLngToPolarMgrs(lat, lng, 10)
        const ups = polarMgrsToUps(mgrs.replace(/\s/g, ''))
        if (!ups) throw new Error(`Could not read ${mgrs}`)

        const corner = upsToLatLng(ups)
        expect(latLngToPolarMgrs(corner.lat, corner.lng, 10)).toBe(mgrs)
      }
    }
  })

  it('reads lowercase references and shorter digit runs', () => {
    expect(polarMgrsToUps('zah')).toBeUndefined()
    expect(polarMgrsToUps('zah00')).toEqual({
      zone: 'Z',
      easting: 2000000,
      northing: 2000000
    })
    expect(polarMgrsToUps('YZB0352')).toEqual({
      zone: 'Y',
      easting: 1903000,
      northing: 1452000
    })
  })

  it.each([
    // Z has no column D, Y no column A, north no row Q
    'ZDH0000000000',
    'YAH0000000000',
    'ZAQ0000000000',
    // Odd and over-long digit runs
    'ZAH000',
    'ZAH000000000000',
    // Not a polar zone
    'CAH0000000000'
  ])('rejects %s', (input) => {
    expect(isPolarMgrs(input)).toBe(false)
  })
})
