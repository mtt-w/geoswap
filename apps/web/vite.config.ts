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
  worker: {
    format: 'es'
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
    }
  }
})
