// A circle of files that use each other at the top level can stop the built app at its start ("Cannot access ... before initialization"), and no other Node test shows it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
/** Files that a file loads at its start: not import(), not files with a ?mark (they are addresses or workers). */
const needs = (file) => [...readFileSync(file, 'utf8').matchAll(/^(?:import|export)\b[^'"\n]*?(?:from\s*)?['"](\.[^'"?]+\.js)['"]/gm)].map((m) => resolve(dirname(file), m[1])).filter(existsSync)
/** The first circle that somebody meets from this file, as a list of names. */
export function circle(from, next = needs) {
  const done = new Set(), way = []
  const go = (f) => { const k = way.indexOf(f); if (k >= 0) return way.slice(k).concat(f); if (done.has(f)) return null; way.push(f); for (const n of next(f)) { const c = go(n); if (c) return c } way.pop(); done.add(f); return null }
  return go(from)
}
test('the search finds a circle and only a circle', () => {
  const list = { a: ['b', 'c'], b: ['c'], c: [], d: ['e'], e: ['f'], f: ['e'] }; assert.equal(circle('a', (f) => list[f]), null); assert.deepEqual(circle('d', (f) => list[f]), ['e', 'f', 'e'])
})
test('no file of src/engine/ana, src/engine/characters, the world or the panel loads a circle of files', () => {
  const list = ['src/engine/ana/', 'src/engine/characters/'].flatMap((d) => readdirSync(root + d).filter((f) => f.endsWith('.js')).map((f) => d + f)).concat('src/worlds/ana.js', 'src/person-panel.js'), wrong = new Set()
  assert.ok(needs(root + 'src/engine/ana/skin.js').length > 4)
  for (const start of list) { const c = circle(root + start); if (c) wrong.add(c.map((f) => relative(root, f)).join(' -> ')) }
  assert.deepEqual([...wrong], [])
})
