import { defineConfig } from 'tsup'

const shared = {
  dts: true,
  sourcemap: true,
  treeshake: true,
  external: ['react'],
  // Both builds write to dist/ in parallel; `pnpm build` empties it first
  clean: false,
}

export default defineConfig([
  {
    ...shared,
    // Every source file is an entry, so each is its own module in dist/: apps'
    // bundlers then keep the modals' bodies (`import()`ed by `lazyModals.tsx`),
    // and only them, out of the app's first chunk. (With only index and search
    // as entries, esbuild merges the files reached from the same entries into
    // one chunk, and apps' bundlers can't split a module.)
    entry: ['src/**/*.ts', 'src/**/*.tsx'],
    format: ['esm'],
    dts: { entry: ['src/index.ts', 'src/search.ts'] },
  },
  {
    ...shared,
    entry: ['src/index.ts', 'src/search.ts'],
    format: ['cjs'],
  },
])
