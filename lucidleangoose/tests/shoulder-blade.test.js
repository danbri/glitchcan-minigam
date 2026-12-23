import test from 'node:test'
import assert from 'node:assert/strict'
import { shoulderGirdle } from '../src/engine/characters/shoulder-blade.js'
const at = { joint: [-9, 1379, 184], sc: [28.2, 1432.2, 25.5], ac: [-17.2, 1411.3, 164.3] }, go = (m, p) => [0, 4, 8].map((r) => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3]), near = (a, b, e = 1e-9) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < e, v + ' ' + b[i])), flip = (p) => [p[0], p[1], -p[2]]
const arm = (deg, plane) => { const a = (deg * Math.PI) / 180, b = (plane * Math.PI) / 180; return [Math.sin(a) * Math.cos(b), -Math.cos(a), Math.sin(a) * Math.sin(b)] }
test('a hanging arm changes nothing', () => { const g = shoulderGirdle([0, -1, 0], false, at); for (const m of [g.blade, g.collar]) near(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]) })
test('the joint of the arm and the inner end of the collar bone stay, and the outer ends of collar bone and blade stay within 9 mm', () => {
  for (const plane of [0, 45, 90, 180]) for (let d = 0; d <= 175; d += 5) { const g = shoulderGirdle(arm(d, plane), false, at); near(go(g.blade, at.joint), at.joint, 1e-6); near(go(g.collar, at.sc), at.sc, 1e-6); assert.ok(Math.hypot(...go(g.collar, at.ac).map((v, i) => v - go(g.blade, at.ac)[i])) < 9, d + ' ' + plane) }
})
test('left is the mirror image of right, and there is no jump', () => {
  let last
  for (let d = 0; d <= 175; d += 1) { const r = shoulderGirdle(arm(d, 60), false, at), l = shoulderGirdle(flip(arm(d, 60)), true, at), p = [-60, 1300, 110]; for (const k of ['blade', 'collar']) near(go(l[k], flip(p)), flip(go(r[k], p)), 1e-6); const q = go(r.blade, p); if (last) assert.ok(Math.hypot(...q.map((v, i) => v - last[i])) < 1.5); last = q }
})
