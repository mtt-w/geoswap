import { handleInstalled } from '@/utils/releaseUpdates'
import { storeLastSeenVersion } from '@/utils/storage'
import { defineBackground } from '#imports'
import { browser } from 'wxt/browser'

// Only listens for installs and updates, to set up release notes and open
// the changelog after a major update. tabs.create needs no permission. Not
// persistent: Firefox's MV2 background page wakes only for the event.
export default defineBackground({
  persistent: false,
  main() {
    browser.runtime.onInstalled.addListener((details) => {
      void handleInstalled(details, {
        currentVersion: browser.runtime.getManifest().version,
        lastSeenVersion: storeLastSeenVersion,
        openTab: (url) => browser.tabs.create({ url })
      })
    })
  }
})
