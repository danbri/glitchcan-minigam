import test from 'node:test'
import assert from 'node:assert/strict'
import { headTurn, FREE } from '../src/engine/ana/head-turn.js'
const rest = [0.02, 1.55, 0], pivot = [-0.03, 1.5, 0], deg = 180 / Math.PI
const still = () => { const l = new Float32Array(12 * 17); for (let b = 0; b < 17; b++) l.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], 12 * b); l.set(rest, 192); return l }
const at = (side, d = 0.75) => [pivot[0] + d * Math.cos(side / deg), pivot[1] + 0.09, d * Math.sin(side / deg)]
const run = (eye, t = 3) => { const h = headTurn(rest, pivot), l = still(); let o; for (let i = 0; i < t * 60; i++) o = h.step(1 / 60, l, eye); return { h, o, l } }
test('small angles are for the eyes alone, and the solved links do not change', () => { const { o, l } = run(at(5)); assert.equal(o, l); const big = run(at(35)); assert.deepEqual(big.l, still()); assert.notEqual(big.o, big.l) })
test('the head takes the rest, so the eyes stay under 25 degrees', () => { for (const side of [-60, -35, 20, 35, 55]) { const [y] = run(at(side)).h.angles, left = side - y * deg; assert.ok(Math.abs(left) <= 25, `${side}: ${left}`); assert.ok(Math.abs(left - Math.sign(side) * FREE * deg) < 6.5) } })
test('the head comes after the eyes, with no swing past the goal', () => { const h = headTurn(rest, pivot), l = still(); let most = 0, early = 0; for (let i = 0; i < 180; i++) { h.step(1 / 60, l, at(40)); if (i === 5) early = h.angles[0] * deg; most = Math.max(most, h.angles[0] * deg) } assert.ok(early < 8, String(early)); assert.ok(most < 32.5, String(most)) })
test('a viewer behind her, or a task for the eyes: the head goes back', () => { assert.ok(Math.abs(run(at(150)).h.angles[0]) < 1e-3); const { h, l } = run(at(40)); for (let i = 0; i < 240; i++) h.step(1 / 60, l, null); assert.ok(Math.abs(h.angles[0]) < 1e-3) })
test('the turn is a rotation about the pivot, to the side of the viewer', () => { const { o } = run(at(40)), R = [0, 1, 2].map((r) => [...o.slice(195 + 3 * r, 198 + 3 * r)]); assert.ok(R[2][0] > 0.4); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(R.reduce((s, r) => s + r[i] * r[j], 0) - +(i === j)) < 1e-5); const p = pivot.map((_, r) => o[192 + r] + R[r].reduce((s, v, k) => s + v * (pivot[k] - rest[k]), 0)); p.forEach((v, k) => assert.ok(Math.abs(v - pivot[k]) < 1e-5)) })
