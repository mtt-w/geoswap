/**
 * Utility to clear all stored coordinates data
 * Useful for debugging storage issues
 */
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue
} from './storage'

export async function clearStoredCoordinates() {
  await storeSubmittedValue.setValue('')
  await storeSelectedFormat.setValue('Unknown')
  await storeSubmitted.removeValue()
  await storeFormatFallback.removeValue()
  console.log('Cleared stored coordinates')
}

// Make it available in console for debugging
if (typeof window !== 'undefined') {
  ;(window as any).clearStoredCoordinates = clearStoredCoordinates
}
