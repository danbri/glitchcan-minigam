import test from 'node:test'
import assert from 'node:assert/strict'
import { ANA_BODY, BONE_INDEX, carry, countNumbers, skinShapes } from '../src/engine/characters/skin-shapes.js'

const all = (s) => [...s.trunk, ...s.limbs.flatMap((l) => l.parts)], same = (m) => { const M = new Float64Array(12 * 110); for (let b = 0; b < 110; b++) M.set(m, 12 * b); return M }
const near = (a, b, e = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < e, i + ': ' + v + ' ' + b[i]))

test('every shape is a finite number list with known bones and a radius above zero', () => {
  const s = skinShapes(); for (const p of all(s)) { assert.ok(p.v.every(Number.isFinite), p.n); for (const b of p.bones) assert.ok(BONE_INDEX[b], p.n + ' ' + b); for (const r of p.t === 'c' ? p.v.slice(6, 8) : p.v.slice(3, 6)) assert.ok(r > 3, p.n) }
  assert.ok(countNumbers(s) < 1000)
})
test('the rest pose changes nothing, and the left side is the mirror image', () => {
  const s = skinShapes(), c = carry(s, same([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])), a = all(s)
  all(c).forEach((p, i) => { near(p.v, a[i].v, 1e-6); if (p.w) assert.ok(Math.abs(p.w[2] + p.v[2]) < 1e-6 && Math.abs(p.w[1] - p.v[1]) < 1e-6) })
})
test('one turn of all bones is a turn of the whole body', () => {
  const s = skinShapes(), c = carry(s, same([0, 0, 1, 0.1, 0, 1, 0, 0.2, -1, 0, 0, 0])), a = all(s)
  all(c).forEach((p, i) => { const [x, y, z] = a[i].v; near(p.v.slice(0, 3), [z + 100, y + 200, -x], 1e-6); if (p.t === 'e') near(p.v.slice(3, 6), a[i].v.slice(3, 6)) })
})
test('body numbers move the shapes: a longer shin moves the calf, more fat makes each part of the trunk thicker', () => {
  const long = structuredClone(ANA_BODY); long.joints.knee[1] += 60; long.joints.hip[1] += 60; const calf = (b) => skinShapes(b).limbs[0].parts.find((p) => p.n === 'inner calf').v[1]
  assert.ok(calf(long) - calf(ANA_BODY) > 30)
  const soft = structuredClone(ANA_BODY); for (const k in soft.fat) soft.fat[k] += 5; const b = skinShapes(ANA_BODY).trunk; skinShapes(soft).trunk.forEach((p, i) => { if (!p.cut && p.t === 'e') assert.ok(p.v[3] - b[i].v[3] > 4.9) })
})
