/**
 * Convert decimal degrees to Degrees Decimal Minutes (DDM) format
 */

import type { DDMCoordinate } from '../types'

export function toDDM(lat: number, lng: number): DDMCoordinate {
  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'
  
  const absLat = Math.abs(lat)
  const absLng = Math.abs(lng)
  
  const latDeg = Math.floor(absLat)
  const latMin = (absLat - latDeg) * 60
  
  const lngDeg = Math.floor(absLng)
  const lngMin = (absLng - lngDeg) * 60
  
  return {
    lat: `${latDeg}° ${latMin.toFixed(3)}' ${latDir}`,
    lng: `${lngDeg}° ${lngMin.toFixed(3)}' ${lngDir}`
  }
}
