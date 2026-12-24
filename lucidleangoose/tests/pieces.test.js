import test from 'node:test'
import assert from 'node:assert/strict'
import { inMap, inView, pieces, runs } from '../src/engine/pieces.js'
/** Small triangles at random places, and a large floor. */
function field(n) {
  let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, places = [], indices = []
  const add = (p) => { indices.push(places.length); places.push(p) }
  for (const p of [[-50, 0, -50], [50, 0, -50], [0, 0, 50]]) add(p)
  for (let i = 0; i < n; i++) { const c = [20 * rand() - 10, 3 * rand(), 20 * rand() - 10]; for (let k = 0; k < 3; k++) add(c.map((v) => v + 0.1 * rand())) }
  const bytes = new ArrayBuffer(20 * places.length), f = new Float32Array(bytes); places.forEach((p, i) => f.set(p, 5 * i)); return { places, vertices: new Uint8Array(bytes), indices: new Uint32Array(indices) }
}
const triangles = (l) => Array.from({ length: l.length / 3 }, (_, t) => [...l.slice(3 * t, 3 * t + 3)].join()).sort()
test('the pieces hold each triangle once, inside of their spheres', () => {
  const { places, vertices, indices } = field(4000), was = triangles(indices), list = pieces(vertices, 20, indices, 1.5)
  assert.deepEqual(triangles(indices), was); assert.equal(list.reduce((n, p) => n + p.count, 0), indices.length); assert.ok(list.length > 50 && list.length < 800)
  for (const p of list) for (let i = p.from; i < p.from + p.count; i++) assert.ok(Math.hypot(...places[indices[i]].map((v, k) => v - p.at[k])) <= p.r + 1e-5)
})
test('a part of the buffer can be sorted alone', () => { const { vertices, indices } = field(300), head = indices.slice(0, 300), list = pieces(vertices, 20, indices, 2, { from: 300 }); assert.deepEqual(indices.slice(0, 300), head); assert.equal(list[0].from, 300) })
test('the kinds stand one after the other, and no piece has two of them', () => {
  const { vertices, indices } = field(900), was = triangles(indices), kindOf = (i) => Math.floor(i / 3) % 3, list = pieces(vertices, 20, indices, 1.5, { kindOf }), small = list.filter((p) => p.r < 5)
  assert.deepEqual(triangles(indices), was); for (const p of list) for (let i = p.from; i < p.from + p.count; i++) assert.equal(kindOf(indices[i]), p.kind)
  assert.deepEqual(small.map((p) => p.kind), small.map((p) => p.kind).sort()); assert.equal(new Set(small.map((p) => p.kind)).size, 3)
})
test('no triangle that the camera sees is left out, and most others are', () => {
  const { places, vertices, indices } = field(4000), list = pieces(vertices, 20, indices, 1.5), view = { eye: [1, 1.5, 6], fw: [0, 0, -1], rt: [1, 0, 0], up: [0, 1, 0], f: Math.tan(0.297) }, shape = 0.5
  for (const rows of [[0, 1], [0.5, 0.7]]) {
    const drawn = new Uint8Array(indices.length), out = runs(list, inView(view, shape, rows)); for (const [from, count] of out) drawn.fill(1, from, from + count)
    let seen = 0; for (let i = 0; i < indices.length; i++) { const [x, y, z] = places[indices[i]], d = 6 - z, u = (x - 1) / d / (view.f * shape), v = (1 - (y - 1.5) / d / view.f) / 2; if (d > 0 && Math.abs(u) < 1 && v > rows[0] && v < rows[1]) { seen++; assert.ok(drawn[i]) } }
    assert.ok(seen > 20 && out.reduce((n, r) => n + r[1], 0) < 0.45 * indices.length)
  }
})
test('a light map gets all that stands between it and the lamp', () => { const see = inMap([0.5, 0, 0, 0, 0, 0, 0.5, 0]); assert.ok(see({ at: [1.9, 9, 0], r: 0.1 })); assert.ok(see({ at: [2.4, 9, 0], r: 0.5 })); assert.ok(!see({ at: [2.6, 9, 0], r: 0.5 })) })
