import babel from '@rolldown/plugin-babel'
import { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  imports: false,
  srcDir: 'src',
  manifest: { permissions: ['storage'] },
  modules: ['@wxt-dev/module-react', '@wxt-dev/auto-icons'],
  react: {
    vitePluginsBefore: [babel({ presets: [reactCompilerPreset()] })]
  }
})
