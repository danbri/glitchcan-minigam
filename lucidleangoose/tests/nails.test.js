// Finger nails (src/engine/ana/nails.js): each plate lies on the back of its finger, on the mesh of the hand.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../scripts/garments/figure-node.mjs'
import { EDGE, NO_WRIST, nailAt, nails, nailsWGSL } from '../src/engine/ana/nails.js'
const { hands } = await import('../docs/studies/hands/hand-skin.js?v=7')

test('each of the five digits has a nail on the mesh, on the back of the finger', async () => {
  const m = await hands('F'), d = new DataView(m.raw.buffer, m.raw.byteOffset), found = {}, sides = {}
  for (let i = 0; i < m.n; i++) { const p = [0, 2, 4].map((k) => d.getInt16(40 * i + 24 + k, true) / 100), side = p[2] < 0 && i >= m.n / 2 ? 1 : 0, hit = nailAt(p); if (hit) { (found[hit.n] ??= []).push(hit.out); sides[hit.n] = side } }
  assert.deepEqual(Object.keys(found).sort(), nails.map((n) => n.n).sort())
  for (const [n, out] of Object.entries(found)) { assert.ok(out.length >= 4, n + ': ' + out.length + ' points'); assert.ok(Math.max(...out) > 4 && Math.max(...out) < 12, n + ' ' + Math.max(...out)) }
})
test('no plate goes over the end of its finger, and none is wider than the finger', () => {
  for (const n of nails) { assert.ok(n.half[0] < 7.5 && n.half[0] > 3.5, n.n); assert.ok(Math.abs(n.middle - n.half[1]) > EDGE) }
})
test('the shader has one line for each digit', () => { const t = nailsWGSL(NO_WRIST); for (const n of nails) assert.ok(t.includes('// ' + n.n)) })
