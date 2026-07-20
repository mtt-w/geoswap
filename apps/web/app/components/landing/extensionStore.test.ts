import { describe, expect, it } from 'vitest'

import { extensionStores, getPreferredExtensionStore } from './extensionStore'

describe('extension stores', () => {
  it('links to both published extension listings', () => {
    expect(extensionStores.chrome.url).toBe(
      'https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg'
    )
    expect(extensionStores.firefox.url).toBe(
      'https://addons.mozilla.org/en-US/firefox/addon/geoswap/'
    )
  })

  it('prefers Firefox Add-ons for Firefox requests', () => {
    expect(
      getPreferredExtensionStore(
        'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'
      )
    ).toBe('firefox')
  })

  it('uses the Chrome Web Store for Chromium and unknown browsers', () => {
    expect(
      getPreferredExtensionStore('Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36')
    ).toBe('chrome')
    expect(getPreferredExtensionStore(null)).toBe('chrome')
  })
})
