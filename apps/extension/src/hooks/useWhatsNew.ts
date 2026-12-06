import { whatsNewSince } from '@/utils/releaseUpdates'
import { storeLastSeenVersion } from '@/utils/storage'
import { browser } from 'wxt/browser'

import { useStorage } from './useStorage'

// The release notes the user hasn't seen since a major or minor update, and
// a way to mark them seen.
export const useWhatsNew = () => {
  const { value: lastSeenVersion, setValue } = useStorage(storeLastSeenVersion)
  const currentVersion = browser.runtime.getManifest().version

  return {
    currentVersion,
    notes: whatsNewSince(lastSeenVersion, currentVersion),
    dismiss: () => setValue(currentVersion)
  }
}
