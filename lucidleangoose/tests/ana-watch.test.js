import test from 'node:test'
import assert from 'node:assert/strict'
import { KIND, watch } from '../src/engine/ana/watch.js'

// A forearm of 52 x 40 mm at the left wrist, in metres.
const arm = () => {
  const pos = [], index = [], N = 40
  for (let r = 0; r < 12; r++) for (let i = 0; i < N; i++) { const a = (2 * Math.PI * i) / N; pos.push(-0.018 + 0.026 * Math.cos(a), 0.84 + r * 0.01, -0.235 + 0.02 * Math.sin(a)) }
  for (let r = 0; r < 11; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; index.push(a, b, a + N, b, b + N, a + N) }
  return { pos, index, part: new Uint8Array(pos.length / 3).fill(1) }
}
test('the strap lies on the skin and the case on the outer side of the left wrist', () => {
  const m = arm(), w = watch(m, 1, [-0.018, 0.864, 0.235]); assert.ok(w.count > 300)
  for (const { p, kind, from } of w.points) {
    const r = Math.hypot((p[0] + 0.018) / 0.026, (p[2] + 0.235) / 0.02)
    if (kind === KIND.leather) assert.ok(r > 1 && r < 1.2, 'strap at ' + r); else assert.ok(p[2] < -0.245, 'case outside')
    assert.ok(Math.abs(m.pos[3 * from + 1] - p[1]) < 0.03)
  }
  assert.ok(Math.max(...w.index) < w.count)
})
test('triangles look the way of their normals', () => {
  const w = watch(arm(), 1, [-0.018, 0.864, 0.235]); let wrong = 0
  for (let t = 0; t < w.index.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => w.points[w.index[t + k]]), u = b.p.map((v, k) => v - a.p[k]), v = c.p.map((q, k) => q - a.p[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n.reduce((s, x, k) => s + x * (a.n[k] + b.n[k] + c.n[k]), 0) < -1e-12) wrong++ }
  console.log('wrong', wrong, 'of', w.index.length / 3); assert.equal(wrong, 0)
})
test('no arm, no watch', () => assert.equal(watch({ pos: [], index: [], part: [] }, 1, [0, 1, 0]).count, 0))
