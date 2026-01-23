/**
 * Utility to clear all stored coordinates data
 * Useful for debugging storage issues
 */
import { storeSubmitted, storeSubmittedValue } from './storage'

export async function clearStoredCoordinates() {
  await storeSubmittedValue.setValue('')
  await storeSubmitted.setValue(undefined as any)
  console.log('✅ Cleared stored coordinates')
}

// Make it available in console for debugging
if (typeof window !== 'undefined') {
  ;(window as any).clearStoredCoordinates = clearStoredCoordinates
}
