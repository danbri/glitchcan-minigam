// The collar of the shirt lies near her neck and leans with it (src/engine/ana/collar.js), and the cuff has a clean border on the forearm (arm-in-sleeve.js). Record: docs/people-body/garments.md, "The collar follows the neck".
import test from 'node:test'
import assert from 'node:assert/strict'
import { dressed, root } from '../scripts/garments/figure-node.mjs'
import { neckMesh, posed, recorded, seams, widest } from '../scripts/garments/holes.mjs'

const { nearer, withHead } = await import(new URL('src/engine/ana/collar.js', root)), { BEHIND } = await import(new URL('src/engine/ana/arm-in-sleeve.js', root))
const g = await dressed(false), a = g.userData, index = g.geometry.index.array, X = a.pos, worn = [...new Set(index)], SHIRT = 2, HEAD = 16

test('the way of the cloth goes only to the neck, ends at the shoulder, and has no step', () => {
  for (let k = 0; k < 72; k++) { let last; for (let y = 1.42; y < 1.56; y += 0.001) { const t = (k * Math.PI) / 36, d = nearer(0.08 * Math.cos(t), y, 0.08 * Math.sin(t)); assert.ok(d >= 0 && d < 0.03); if (last !== undefined) assert.ok(Math.abs(d - last) < 0.0016, 'step ' + d + ' ' + last); last = d } }
  assert.equal(nearer(-0.14, 1.47, 0), 0); assert.equal(nearer(-0.08, 1.42, 0), 0); assert.equal(withHead(-0.08, 1.48, 0), 0)
})
test('at the back and the sides the stand is 5 to 32 mm from the neck, at rest and when she lies on her side; no seam opens', async () => {
  const neck = neckMesh(), P = neck.pos, near = [...Array(P.length / 3).keys()].filter((j) => P[3 * j + 1] > 1.44 && P[3 * j + 1] < 1.6 && Math.hypot(P[3 * j], P[3 * j + 2]) < 0.1), poses = await recorded(), joins = seams(a, index)
  const stand = worn.filter((i) => a.part[i] === SHIRT && X[3 * i + 1] > 1.5 && X[3 * i] < -0.02 && Math.hypot(X[3 * i] + 0.005, X[3 * i + 2]) < 0.068); assert.ok(stand.length > 40, stand.length + ' points')
  for (const [name, M] of [['rest', null], ['right', poses['fall to the right side'].at(-1)], ['left', poses['fall to the left side'].at(-1)]]) {
    const Q = M ? posed(a, M) : X, put = (b, v) => [0, 4, 8].map((r) => M[12 * b + r] * v[0] + M[12 * b + r + 1] * v[1] + M[12 * b + r + 2] * v[2] + M[12 * b + r + 3]), at = near.map((j) => { const v = [P[3 * j], P[3 * j + 1], P[3 * j + 2]]; if (!M) return v; const h = put(HEAD, v), c = put(1, v), s = neck.share[j]; return h.map((x, k) => x * (1 - s) + c[k] * s) })
    const gaps = stand.map((i) => Math.min(...at.map((p) => Math.hypot(Q[3 * i] - p[0], Q[3 * i + 1] - p[1], Q[3 * i + 2] - p[2])))); assert.ok(Math.max(...gaps) < 0.032, name + ' most ' + Math.max(...gaps)); assert.ok(Math.min(...gaps) > 0.005, name + ' least ' + Math.min(...gaps)); if (M) assert.ok(widest(joins, Q)[0] < 0.002, name + ' seam ' + widest(joins, Q)[0])
  }
})
test('the end of the sleeve lies behind the lining of the cuff, so no torn edge shows on the forearm', () => {
  for (const side of [1, -1]) {
    const middle = [-0.018, 0.229], r = (i) => Math.hypot(X[3 * i] - middle[0], side * X[3 * i + 2] - middle[1]), here = worn.filter((i) => a.part[i] === SHIRT && side * X[3 * i + 2] > 0.17 && r(i) < 0.056 && X[3 * i + 1] > 1.012 && X[3 * i + 1] < 1.04), old = here.filter((i) => i < a.sewn), cuff = here.filter((i) => i >= a.sewn), skin = worn.filter((i) => a.part[i] === 1 && side * X[3 * i + 2] > 0.17 && X[3 * i + 1] > 1.01 && X[3 * i + 1] < 1.04)
    const angle = (i) => Math.atan2(side * X[3 * i + 2] - middle[1], X[3 * i] - middle[0]), least = (i, list) => Math.min(...list.filter((j) => Math.abs(Math.sin((angle(i) - angle(j)) / 2)) < 0.07).map(r)); assert.ok(old.length > 5)
    for (const i of old) assert.ok(r(i) > least(i, cuff) + BEHIND / 4, `${i}: ${r(i)} ${least(i, cuff)}`); for (const i of skin) assert.ok(least(i, cuff) - r(i) > 0.002, `skin ${i}: ${r(i)} ${least(i, cuff)}`)
  }
})
