// The skin of the arm goes on inside the sleeve (src/engine/ana/arm-in-sleeve.js), so that nobody sees a ragged end of the forearm in a rolled cuff. Record: docs/people-body/garments.md, "The arm in the sleeve".
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dressed, root } from '../scripts/garments/figure-node.mjs'

const load = (p) => import(new URL(p, root)), { TOP } = await load('src/engine/ana/arm-in-sleeve.js'), { open } = await load('src/engine/ana/outfit.js'), { PART } = await load('src/engine/ana/outfit-wgsl.js')
const u = gunzipSync(readFileSync(new URL('public/characters/ana-orchard.bin', root))), shirt = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), g = await dressed(false), a = g.userData, index = g.geometry.index.array
const place = (a, i) => [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]]

test('the skin goes on at least 60 mm over the edge of the cuff, on both arms', () => {
  for (const side of [1, -1]) {
    let edge = 9; for (let i = 0; i < shirt.n; i++) if (shirt.part[i] === PART.inner && side * shirt.pos[3 * i + 2] > 0) edge = Math.min(edge, shirt.pos[3 * i + 1]); assert.ok(edge > 0.9 && edge < 1.1, 'edge ' + edge)
    let top = 0; for (let i = 0; i < a.n; i++) if (a.part[i] === 1 && side * a.pos[3 * i + 2] > 0.15 && a.pos[3 * i + 1] < 1.25) top = Math.max(top, a.pos[3 * i + 1]); assert.ok(top - edge > 0.06, `${top} over ${edge}`); assert.ok(Math.abs(top - TOP) < 1e-3)
  }
})
test('from the hand to the last ring the arm has no hole: its only free edge is at the top', () => {
  for (const side of [1, -1]) {
    const name = new Map(), id = (i) => { const k = place(a, i).map((v) => Math.round(v * 1e5)).join(); return name.get(k) ?? (name.set(k, i), i) }, edges = new Map()
    for (let j = 0; j < index.length; j += 3) { const t = [index[j], index[j + 1], index[j + 2]]; if (!t.every((i) => a.part[i] === 1 && side * a.pos[3 * i + 2] > 0.15 && a.pos[3 * i + 1] > 0.95 && a.pos[3 * i + 1] < 1.25)) continue; const q = t.map(id); for (let k = 0; k < 3; k++) { const e = [q[k], q[(k + 1) % 3]].sort((x, y) => x - y).join(); edges.set(e, (edges.get(e) ?? 0) + 1) } }
    const free = [...edges].filter(([, n]) => n === 1).map(([e]) => e.split(',').map(Number)).filter((e) => e.every((i) => a.pos[3 * i + 1] > 0.98)); assert.ok(free.length > 8); assert.ok(free.every((e) => e.every((i) => Math.abs(a.pos[3 * i + 1] - TOP) < 1e-3)), 'free edges at ' + [...new Set(free.flat().map((i) => a.pos[3 * i + 1].toFixed(3)))])
  }
})
test('the arm in the sleeve moves with the bones of its own arm, with shares that add up to 1', () => {
  let seen = 0; for (let i = 0; i < a.n; i++) { if (a.part[i] !== 1 || a.pos[3 * i + 1] < 1.04 || a.pos[3 * i + 1] > TOP + 1e-3 || Math.abs(a.pos[3 * i + 2]) < 0.15) continue; seen++; let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) s += a.wt[k]; assert.ok(Math.abs(s - 1) < 0.01, 'sum ' + s) } assert.ok(seen > 300, seen + ' points')
})
