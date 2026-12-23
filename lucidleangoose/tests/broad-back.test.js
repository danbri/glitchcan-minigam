import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { BACK, broadBack, ownCorners, shareOfWay } from '../src/engine/characters/broad-back.js'
import { COUNT, boneIndex } from '../src/engine/characters/layer-rig.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
const data = await readHeadSdf(readFileSync(new URL('../public/characters/ana-body-muscles.bin', import.meta.url))), own = ownCorners(data), { corner, cell, bone, share } = own.a, n = corner.length / 3
const still = () => { const M = new Float32Array(12 * COUNT); for (let i = 0; i < COUNT; i++) M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; return M }
/** The right arm to the side by an angle about the shoulder. */
const raised = (deg) => { const M = still(), a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), J = [-0.03, 1.375, 0.17], o = 12 * boneIndex('humerus'); M.set([1, 0, 0, 0, 0, c, s, J[1] - c * J[1] - s * J[2], 0, -s, c, J[2] + s * J[1] - c * J[2]], o); return M }
const back = broadBack({ own: own.own, cell, rest: corner, bones: Uint8Array.from({ length: 4 * n }, (_, i) => bone[8 * (i >> 2) + (i & 3)]), shares: share, side: 1 })
const start = () => { const p = new Float32Array(4 * n); for (let i = 0; i < n; i++) p.set(corner.subarray(3 * i, 3 * i + 3), 4 * i); return p }
const at = (p, i) => [p[4 * i], p[4 * i + 1], p[4 * i + 2]], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

test('the broad back muscle and its tendon have corners of their own, at the same places', () => {
  const mine = new Set(own.own), used = new Set(own.own.flatMap((b) => [...cell.subarray(8 * b, 8 * b + 8)]))
  for (let b = 0; b < cell.length / 8; b++) for (let k = 0; k < 8; k++) { const c = cell[8 * b + k], was = data.a.cell[8 * b + k]; if (!mine.has(b)) assert.ok(!used.has(c)); assert.deepEqual([...corner.subarray(3 * c, 3 * c + 3)], [...data.a.corner.subarray(3 * was, 3 * was + 3)]) }
  assert.ok(n > data.a.corner.length / 3 && n < 1.1 * (data.a.corner.length / 3))
})
test('with the arm down nothing moves', () => { const p = start(), was = p.slice(); back.move(still(), p); assert.deepEqual(p, was) })
test('a raised arm makes the whole muscle longer, not three cells at the armpit', () => {
  for (const deg of [60, 90, 120, 150]) {
    const M = raised(deg), p = start(), was = p.slice(); back.move(M, p); const mine = new Set(back.list); for (let i = 0; i < n; i++) if (!mine.has(i)) assert.deepEqual(at(p, i), at(was, i)) // the other muscles stay
    const near = back.list.filter((i) => shareOfWay(at(was, i)) > 0.88); assert.ok(near.length > 4); const o = 12 * boneIndex('humerus')
    for (const i of near) { const e = BACK.end, goal = [0, 1, 2].map((r) => M[o + 4 * r] * e[0] + M[o + 4 * r + 1] * e[1] + M[o + 4 * r + 2] * e[2] + M[o + 4 * r + 3]); assert.ok(Math.abs(far(at(p, i), goal) - far(at(was, i), e)) < 0.02, 'the end stays at the arm bone') }
    const long = own.own.flatMap((b) => [[0, 1], [0, 2], [0, 4], [7, 6], [7, 5], [7, 3]].map(([u, v]) => { const i = cell[8 * b + u], j = cell[8 * b + v]; return far(at(p, i), at(p, j)) / far(at(was, i), at(was, j)) })).sort((a, b) => b - a); assert.ok(long[0] < 2.6, `${deg}: ${long[0]}`)
  }
})
