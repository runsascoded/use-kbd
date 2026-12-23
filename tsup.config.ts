import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/search.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ['react'],
})
