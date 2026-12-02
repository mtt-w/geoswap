import { createBigDataCloudGeocoder } from './bigDataCloud'
import type { LocationDetail, ReverseGeocoder } from './types'

// The one place a reverse geocoding provider is chosen. Every detail level
// uses BigDataCloud for now; a street-level provider is added here. Returns
// null when the provider is not configured.
export function geocoderFor(
  _detail: LocationDetail,
  env: Env
): ReverseGeocoder | null {
  const apiKey = env.BIGDATACLOUD_API_KEY?.trim()
  return apiKey ? createBigDataCloudGeocoder(apiKey) : null
}
