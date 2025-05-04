import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  imports: false,
  srcDir: 'src',
  manifest: { permissions: ['storage'] },
  modules: ['@wxt-dev/module-react'],
  react: {
    vite: {
      babel: {
        plugins: [['babel-plugin-react-compiler']]
      }
    }
  }
})
