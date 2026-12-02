import { fileURLToPath } from 'node:url'
import { cloudflare } from '@cloudflare/vite-plugin'
import { reactRouter } from '@react-router/dev/vite'
import babel from '@rolldown/plugin-babel'
import { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import devtoolsJson from 'vite-plugin-devtools-json'

export default defineConfig({
  build: {
    manifest: true
  },
  plugins: [
    devtoolsJson({
      projectRoot: fileURLToPath(new URL('../..', import.meta.url))
    }),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    reactRouter(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./app', import.meta.url))
    },
    // react-map-gl is hoisted to the repo root, where it would otherwise
    // load the extension's MapLibre 5 instead of this app's MapLibre 6.
    dedupe: ['maplibre-gl']
  }
})
