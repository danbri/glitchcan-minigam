// Compares the SDF formats of Lucid Goose with numbers: size, start, one change, one distance. CPU in Node only, no picture and no GPU. node scripts/sdf-format-bench.mjs [folder with ana-skin.bin]
// Record and what the numbers mean: docs/sdf-formats-20261223.md.
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { compileSDF } from '../src/engine/sdf-graph.js'
import { fromLucid } from '../src/engine/sdf-lucid.js'
import { implicit } from '../src/engine/implicit.js'
import { sampleField } from '../src/engine/field-sample.js'
import { sceneToSexpr } from '../src/engine/lucid-sexpr.js'
import { headTree, headData } from '../src/engine/ana/head-doc.js'
import { pack } from '../src/engine/ana/analytic-head-data.js'

const read = (f) => readFileSync(new URL('../public/' + f, import.meta.url)), kb = (b) => (b / 1000).toFixed(b < 1e4 ? 1 : 0)
const mid = (n, f) => { const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); f(i); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[n >> 1] }
const ms = (v) => v.toFixed(v < 0.1 ? 4 : v < 10 ? 2 : 0), rows = [], row = (...r) => rows.push(r)
const cloud = (lo, hi, n = 400) => Array.from({ length: n }, (_, i) => new Vector3(...[0.7548776662, 0.5698402910, 0.4301597090].map((g, k) => lo.getComponent(k) + (((i + 1) * g) % 1) * (hi.getComponent(k) - lo.getComponent(k)))))

// 1. Portable graph: plain nodes, no expressions.
{
  const text = read('lucid/chunky.json'), doc = JSON.parse(text), g = fromLucid(doc), json = JSON.stringify(g), start = mid(9, () => compileSDF(g)), field = compileSDF(g), box = field.bounds
  const id = Object.keys(g.nodes).find((k) => g.nodes[k].radius || g.nodes[k].radii), n = g.nodes[id], P = cloud(box.min, box.max)
  const edit = mid(99, (i) => field.setNodes({ [id]: n.radius ? { radius: n.radius * (1 + 0.001 * (i % 9)) } : { radii: n.radii.map((v) => v * (1 + 0.001 * (i % 9))) } }))
  row('Portable graph', 'Pip', Object.keys(g.nodes).length, kb(json.length), kb(gzipSync(json).length), ms(start), ms(edit), (mid(9, () => P.forEach((p) => field.distance(p))) / P.length * 1000).toFixed(1))
}
// 2. Live creature document: expressions, templates, channels, regions with bounds.
for (const [name, f] of [['Fox', 'wildlife/fox.json'], ['Gull', 'wildlife/gull.json'], ['Crumble', 'wildlife/crumble.json'], ['Squibb', 'dragon/squibb.json']]) {
  const text = read(f), doc = JSON.parse(text), start = mid(5, () => implicit(doc)), a = implicit(doc), box = a.computeBoundingBox(), P = cloud(box.min, box.max, 150)
  const [key, spec] = Object.entries(doc.params).find(([k, s]) => /size|length|span|girth|width|height/i.test(k) && Number.isFinite(s.value)) ?? Object.entries(doc.params).find(([, s]) => Number.isFinite(s.value))
  const edit = mid(41, (i) => a.lucidState.set(key, spec.value * (1 + 0.001 * (1 + (i % 7))))), sexpr = sceneToSexpr(doc)
  row('Creature document', `${name} (${key})`, a.program.count, `${kb(text.length)}, text ${kb(sexpr.length)}`, kb(gzipSync(sexpr).length), ms(start), ms(edit), (mid(5, () => P.forEach((p) => sampleField(a.program, p))) / P.length * 1000).toFixed(1))
  rows.at(-1).own = { params: Object.keys(doc.params).length, channels: Object.keys(doc.channels ?? {}).length, defs: Object.keys(doc.defs ?? {}).length, rig: !!doc.rig, physics: !!doc.physics }
}
// 3. Fixed tree with a hand-written shader: only numbers change.
{
  const text = read('characters/ana-head.json'), data = JSON.parse(text), { doc } = headTree(data), sexpr = sceneToSexpr(doc)
  row('Fixed tree', "Ana's head", data.shapes.length + data.bumps.length, `${kb(text.length)}, text ${kb(sexpr.length)}`, kb(gzipSync(text).length), ms(mid(9, () => pack(data))), ms(mid(9, () => pack(headData(doc, data)))), 'not measured')
}
// 4. Stored distances in blocks, carried by a cage of tetrahedra.
{
  const file = (process.argv[2] ?? new URL('../public/characters', import.meta.url).pathname) + '/ana-skin.bin'
  if (existsSync(file)) { const z = readFileSync(file), b = gunzipSync(z), head = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4))); row('Stored blocks and cage', "Ana's skin", JSON.stringify(Object.fromEntries(Object.entries(head).filter(([, v]) => typeof v === 'number'))), kb(b.length), kb(z.length), ms(mid(5, () => gunzipSync(z))), 'bake', 'not measured'); console.log('arrays', JSON.stringify(head.arrays)) }
}
console.log('Format | Model | Shapes | Size, kB | Compressed, kB | Start, ms | One number changed, ms | One distance, µs')
for (const r of rows) console.log(r.join(' | '), r.own ? JSON.stringify(r.own) : '')
