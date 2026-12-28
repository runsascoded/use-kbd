#!/usr/bin/env node
// Fail if a build output imports a package that consumers aren't guaranteed to
// have: every bare import must be a `dependency` or a required `peerDependency`.
// (An optional peer imported from the main entry breaks apps that don't install
// it; `cmdk` did, in dist builds from 2026-09-16 to `86e9ec4f`.)
import { readFileSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { dirname, join, normalize } from 'node:path'

const dir = process.argv[2] ?? '.'
const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
const optional = new Set(Object.entries(pkg.peerDependenciesMeta ?? {}).filter(([, m]) => m.optional).map(([name]) => name))
const allowed = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})].filter(name => !optional.has(name)))

const IMPORT = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;])import\s*['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g
const packageName = spec => spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
const isBuiltin = spec => spec.startsWith('node:') || builtinModules.includes(packageName(spec))

const entries = [pkg.module, pkg.main, ...Object.values(pkg.exports ?? {}).flatMap(e => typeof e === 'string' ? [e] : Object.values(e).flat())]
  .filter(f => typeof f === 'string' && /\.(m|c)?js$/.test(f))
const files = [...new Set(entries)]
if (!files.length) throw new Error(`no JS entry files found in ${join(dir, 'package.json')}`)

// Entries, and the chunks they import (code splitting), transitively
const bad = []
const seen = new Set()
const scanned = new Set()
const queue = files.map(f => normalize(f))
while (queue.length) {
  const file = queue.shift()
  if (scanned.has(file)) continue
  scanned.add(file)
  const src = readFileSync(join(dir, file), 'utf8')
  const specs = new Set([...src.matchAll(IMPORT)].map(m => m.slice(1).find(Boolean)))
  for (const spec of specs) {
    if (spec.startsWith('.')) {
      queue.push(normalize(join(dirname(file), spec)))
      continue
    }
    if (spec.startsWith('/') || isBuiltin(spec)) continue
    const name = packageName(spec)
    seen.add(name)
    if (!allowed.has(name)) bad.push(`${file}: imports '${spec}', but '${name}' is ${optional.has(name) ? 'an optional peer' : 'not a dependency or peer'}`)
  }
}
if (bad.length) {
  console.error(bad.join('\n'))
  process.exit(1)
}
console.log(`${files.join(', ')} (+${scanned.size - files.length} chunks): imports only ${[...seen].sort().join(', ')} (all dependencies or required peers)`)
