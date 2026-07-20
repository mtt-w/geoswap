const extensionStores = {
  chrome: {
    browserName: 'Chrome',
    storeName: 'Chrome Web Store',
    url: 'https://chromewebstore.google.com/detail/geoswap/ndennffijihcboipmjfidbfdddejeadg'
  },
  firefox: {
    browserName: 'Firefox',
    storeName: 'Firefox Add-ons',
    url: 'https://addons.mozilla.org/en-US/firefox/addon/geoswap/'
  }
} as const

type ExtensionStore = keyof typeof extensionStores

const getPreferredExtensionStore = (
  userAgent: string | null
): ExtensionStore => (userAgent?.includes('Firefox/') ? 'firefox' : 'chrome')

export { extensionStores, getPreferredExtensionStore, type ExtensionStore }
