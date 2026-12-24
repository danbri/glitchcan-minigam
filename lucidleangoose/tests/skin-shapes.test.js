import test from 'node:test'
import assert from 'node:assert/strict'
import { ANA_BODY, BONE_INDEX, carry, countNumbers, skinShapes } from '../src/engine/characters/skin-shapes.js'

const all = (s) => [...s.trunk, ...s.limbs.flatMap((l) => l.parts)], same = (m) => { const M = new Float64Array(12 * 110); for (let b = 0; b < 110; b++) M.set(m, 12 * b); return M }
const near = (a, b, e = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < e, i + ': ' + v + ' ' + b[i]))

const even = { ...ANA_BODY, uneven: 0 }
test('every shape has a name, finite numbers, known bones and a radius above zero', () => {
  const s = skinShapes(); for (const p of all(s)) {
    assert.ok(p.n && p.v.every(Number.isFinite), p.n); for (const b of p.bones) assert.ok(BONE_INDEX[b], p.n + ' ' + b); if (p.t === 'b') assert.ok(Number.isFinite(p.high) && Math.abs(p.high) < 12, p.n)
    for (const r of p.t === 's' ? p.tab.rows.flatMap((r) => r.slice(2, 6)) : p.t === 'c' ? p.v.slice(6, 8) : p.v.slice(3, 6)) assert.ok(r > 3, p.n)
  }
  assert.ok(countNumbers(s) < 3000) // a budget, not a limit of a program; raised from 2600 for creases, webs and nails
})
test('the rest pose changes nothing, and without unevenness the left side is the mirror image', () => {
  const s = skinShapes(even), c = carry(s, same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])), a = all(s)
  all(c).forEach((p, i) => { near(p.v, a[i].v, 1e-6); if (p.w) assert.ok(Math.abs(p.w[2] + p.v[2]) < 1e-6 && Math.abs(p.w[1] - p.v[1]) < 1e-6) })
  for (const A of [c.arc, ...c.limbs.flatMap((l) => l.arcs)]) for (const f of A) { near(f.slice(0, 3), f.slice(12, 15), 1e-6); near(f.slice(3, 12), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-9); assert.ok(Math.abs(f[15] - 1) < 1e-9) }
})
test('the left side differs a little', () => {
  const c = carry(skinShapes(), same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])), d = all(c).filter((p) => p.odd).map((p) => Math.abs(p.w[1] - p.v[1])); assert.ok(Math.max(...d) > 0.5 && Math.max(...d) <= 1.5)
})
test('one turn of all bones is a turn of the whole body', () => {
  const s = skinShapes(even), c = carry(s, same([0, 0, 1, 0.1, 0, 1, 0, 0.2, -1, 0, 0, 0])), a = all(s), go = ([x, y, z]) => [z + 100, y + 200, -x]
  c.limbs.flatMap((l) => l.parts).forEach((p, i) => { const q = a[s.trunk.length + i]; near(p.v.slice(0, 3), q.rest ? q.v.slice(0, 3) : go(q.v), 1e-6) })
  for (const A of [c.arc, ...c.limbs.flatMap((l) => l.arcs)]) for (const f of A) near(f.slice(12, 15), go(f), 1e-6)
})
test('the skin behind a knee bent by 75 degrees does not fold over itself', () => {
  const M = same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), [x, y] = ANA_BODY.joints.knee.map((v) => v / 1000), c = Math.cos(75 / 57.29578), s = Math.sin(75 / 57.29578), turn = [c, s, 0, x - c * x - s * y, -s, c, 0, y + s * x - c * y, 0, 0, 1, 0]; for (const b of ['shin', 'foot']) M.set(turn, 12 * BONE_INDEX[b][0])
  const A = carry(skinShapes(), M).limbs[0].arcs[0], deep = 58, back = A.map((f) => [0, 1, 2].map((r) => f[12 + r] - deep * f[3 + 3 * r])), up = (f) => [f[4], f[7], f[10]] // 58 mm: the skin behind the middle line, measured on the form (distance functions, heights 490 to 550 mm)
  for (let i = 1; i < A.length; i++) { const w = back[i].map((v, r) => v - back[i - 1][r]), u = up(A[i]); assert.ok(w[0] * u[0] + w[1] * u[1] + w[2] * u[2] > 0, 'step ' + i + ' goes back') }
})
test('the skin in front of an elbow bent by 80 degrees does not fold over itself', () => {
  const M = same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), [x, y] = ANA_BODY.joints.elbow.map((v) => v / 1000), c = Math.cos(80 / 57.29578), s = Math.sin(80 / 57.29578), turn = [c, -s, 0, x - c * x + s * y, s, c, 0, y - s * x - c * y, 0, 0, 1, 0]; for (const b of ['fore', 'palm']) M.set(turn, 12 * BONE_INDEX[b][0])
  const A = carry(skinShapes(), M).limbs[1].arcs[0], deep = 41.5, front = A.map((f) => [0, 1, 2].map((r) => f[12 + r] + deep * f[3 + 3 * r])), up = (f) => [f[4], f[7], f[10]] // 41.5 mm: the skin before the middle line, the deepest place measured on the form (heights 1061 to 1141 mm)
  const [wx, wy] = ANA_BODY.joints.wrist.map((v) => v / 1000); assert.ok(turn[0] * wx + turn[1] * wy + turn[3] > x + 0.2, 'the hand goes forward')
  for (let i = 1; i < A.length; i++) { const w = front[i].map((v, r) => v - front[i - 1][r]), u = up(A[i]); assert.ok(w[0] * u[0] + w[1] * u[1] + w[2] * u[2] > 0, 'step ' + i + ' goes back') }
})
test('a bent knee: the ends of the arc go with the bones, and the box holds the foot', () => {
  const M = same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), [x, y] = ANA_BODY.joints.knee.map((v) => v / 1000), turn = [0, 1, 0, x - y, -1, 0, 0, y + x, 0, 0, 1, 0]; for (const b of ['shin', 'foot']) M.set(turn, 12 * BONE_INDEX[b][0])
  const l = carry(skinShapes(), M).limbs[0], A = l.arcs[0], on = ([a, b, c]) => [b + 1000 * (x - y), -a + 1000 * (y + x), c]; near(A.at(-1).slice(0, 3), A.at(-1).slice(12, 15), 1e-6); near(on(A[0]), A[0].slice(12, 15), 1e-6)
  const foot = l.parts.find((p) => p.n === 'foot').v; for (let i = 0; i < 3; i++) assert.ok(foot[i] > l.box[0][0][i] && foot[i] < l.box[0][1][i])
})
test('body numbers move the shapes: a longer shin moves the calf, more fat makes the trunk thicker', () => {
  const long = structuredClone(ANA_BODY); long.joints.knee[1] += 60; long.joints.hip[1] += 60; const calf = (b) => skinShapes(b).limbs[0].parts.find((p) => p.n === 'gastrocnemius, inner head').v[1]
  assert.ok(calf(long) - calf(ANA_BODY) > 30)
  const soft = structuredClone(ANA_BODY); for (const k in soft.fat) soft.fat[k] += 5; const b = skinShapes().trunk; skinShapes(soft).trunk.forEach((p, i) => { if (p.t === 'e') assert.ok(p.v[3] - b[i].v[3] > 4.9); if (p.t === 's') p.tab.rows.forEach((r, k) => assert.ok(r[2] - b[i].tab.rows[k][2] > 4.9)) })
})
