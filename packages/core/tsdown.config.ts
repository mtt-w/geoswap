import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'projections/index': 'src/projections/index.ts',
    'projections/definitions': 'src/projections/definitions.ts',
    'country/index': 'src/country/index.ts',
    'country/names': 'src/country/names.ts',
    'bulk/index': 'src/bulk/index.ts',
    'geocode/index': 'src/geocode/index.ts'
  },
  format: ['esm'],
  dts: true,
  clean: true,
  outDir: 'dist',
  target: 'es2022',
  platform: 'neutral',
  fixedExtension: true
})
