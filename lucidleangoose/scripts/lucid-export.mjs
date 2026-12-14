// Export the full source catalogue, independently of the renderer or browser.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { catalog } from '../src/catalog.js'
import { sceneToSexpr } from '../src/engine/lucid-sexpr.js'

const out = process.argv[2] || 'lucid-sexpr'
for (const { path, slug } of catalog) {
  const doc = JSON.parse(readFileSync(new URL('../public/lucid/scenes/' + path, import.meta.url)))
  const dest = resolve(out, slug + '.sexpr')
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, sceneToSexpr(doc) + '\n')
}
console.log('Wrote', catalog.length, 'Lucid documents to', out)
