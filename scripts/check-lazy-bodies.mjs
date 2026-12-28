#!/usr/bin/env node
// Fail if a modal's body is statically reachable from the main ESM entry: they
// load on demand (`import()` in `src/lazyModals.tsx`), so a static import of one
// (e.g. `export { X } from './Omnibar'` in `src/index.ts`) would put it back in
// every app's first chunk. Checked by source file (via sourcemaps), since esbuild
// moves a module's code into whichever chunk its importers share.
import { readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

const dir = process.argv[2] ?? '.'
const ENTRY = 'dist/index.js'
const BODIES = ['src/ShortcutsModal.tsx', 'src/Omnibar.tsx', 'src/LookupModal.tsx']
const STATIC = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|(?:^|[\s;])import\s*['"](\.[^'"]+)['"]/g
const DYNAMIC = /\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g

const imports = (file, re) => [...readFileSync(join(dir, file), 'utf8').matchAll(re)]
  .map(m => normalize(join(dirname(file), m.slice(1).find(Boolean))))
const sources = file => JSON.parse(readFileSync(join(dir, `${file}.map`), 'utf8')).sources
  .map(s => normalize(join(dirname(file), s)))

/** Files statically reachable from `roots`, each mapped to the file it was reached from */
function closure(roots) {
  const via = new Map(roots.map(r => [r, null]))
  const queue = [...roots]
  while (queue.length) {
    const file = queue.shift()
    for (const dep of imports(file, STATIC)) {
      if (via.has(dep)) continue
      via.set(dep, file)
      queue.push(dep)
    }
  }
  return via
}

const eager = closure([ENTRY])
const path = file => file ? [...path(eager.get(file)), file] : []
const bad = [...eager.keys()].flatMap(f => sources(f).filter(s => BODIES.includes(s)).map(s => [s, f]))
if (bad.length) {
  for (const [src, file] of bad) console.error(`${src} loads with ${ENTRY}: it's in ${path(file).join(' → ')}`)
  process.exit(1)
}
const lazy = closure([...eager.keys()].flatMap(f => imports(f, DYNAMIC)))
const lazySources = new Set([...lazy.keys()].flatMap(sources))
const missing = BODIES.filter(b => !lazySources.has(b))
if (missing.length) {
  console.error(`not loaded by an import() from ${ENTRY}'s graph: ${missing.join(', ')}`)
  process.exit(1)
}
console.log(`${BODIES.join(', ')}: only import()ed (${eager.size} dist files load with ${ENTRY})`)
