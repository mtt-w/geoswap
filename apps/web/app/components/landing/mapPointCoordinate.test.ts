import { convertInput } from '@/components/landing/heroConverter'
import { mapPointCoordinate } from '@/components/landing/mapPointCoordinate'
import { describe, expect, it } from 'vitest'

describe('map point conversion', () => {
  it('converts a clicked point as one unambiguous reading', () => {
    const coordinate = mapPointCoordinate(29.9794123, 31.1342456)
    expect(coordinate).toBe('31.134246° N, 29.979412° E')
    const result = convertInput(coordinate)
    expect(result.readings[0].output.detectedFormat).toBe('DD')
    expect(result.readings).toHaveLength(1)
    expect(result.readings[0]).toMatchObject({ lng: 29.979412, lat: 31.134246 })
  })

  it('wraps repeated worlds and handles zero', () => {
    const result = convertInput(mapPointCoordinate(540.25, -0.0000001))
    expect(result.readings).toHaveLength(1)
    expect(result.readings[0]).toMatchObject({ lng: -179.75, lat: 0 })
  })
})
