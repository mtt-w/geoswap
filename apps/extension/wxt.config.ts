import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  imports: false,
  srcDir: 'src',
  manifest: ({ browser }) => ({
    name: 'GeoSwap - A Smarter Coordinate Converter',
    description:
      'GeoSwap parses freeform coordinates, detects formats, and converts between coordinate systems for geospatial workflows.',
    permissions: ['storage'],
    ...(browser === 'firefox' && {
      content_security_policy: {
        extension_pages:
          "script-src 'self'; object-src 'self'; worker-src 'self' blob:;"
      },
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
    // Firefox review requires a reproducible build. Keep the root install files
    // and the extension's private workspace dependencies, but omit unrelated apps.
    sourcesRoot: path.resolve(__dirname, '../..'),
    excludeSources: [
      'apps/web/**',
      'apps/extension/store/**',
      'packages/db/**',
      'docs/**',
      'script/**',
      'seeds/**',
      'AGENTS.md',
      'README.md',
      'eslint.config.mjs',
      'skills-lock.json'
    ]
  },
  modules: ['@wxt-dev/module-react', '@wxt-dev/auto-icons'],
  webExt: {
    disabled: true
  },
  react: {
    vitePluginsBefore: [babel({ presets: [reactCompilerPreset()] })]
  }
})
