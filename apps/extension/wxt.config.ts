import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  imports: false,
  srcDir: 'src',
  manifest: ({ browser }) => ({
    name: 'GeoSwap',
    permissions: ['storage'],
    ...(browser === 'firefox' && {
      // Permanent add-on ID registered with addons.mozilla.org; must never change
      browser_specific_settings: {
        gecko: {
          id: '{74f43a85-cbc9-44e0-9069-1058653e5335}',
          // Coordinates never leave the browser; storage is local-only
          data_collection_permissions: { required: ['none'] }
        }
      }
    })
  }),
  zip: {
    // Firefox review requires source code that builds; workspace deps live at the monorepo root
    sourcesRoot: path.resolve(__dirname, '../..')
  },
  modules: ['@wxt-dev/module-react', '@wxt-dev/auto-icons'],
  webExt: {
    disabled: true
  },
  react: {
    vitePluginsBefore: [babel({ presets: [reactCompilerPreset()] })]
  }
})
