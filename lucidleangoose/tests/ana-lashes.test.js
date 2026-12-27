import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { drawLashes, lashRoots } from '../docs/studies/faces/head.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
const load = (f) => { const b = readFileSync(new URL('../docs/studies/faces/' + f, import.meta.url)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const face = Object.assign(new Face(load('face.bin'), load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }), { openLook: true })
const reflex = new Reflexes(face, 31), run = (n) => { for (let i = 0; i < n; i++) { reflex.step(1 / 120); face.step(1 / 120) } face.pose() }
reflex.signal.busy = 1; reflex.film = 9; run(120)
const roots = lashRoots(face), out = new Float32Array(27 * roots.length), bows = new Float32Array(9 * roots.length); drawLashes(face, roots, out, bows)
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), at = (list, i) => list.subarray(3 * i, 3 * i + 3)
test('the lower half of each lash is a whole ribbon from the lid on, and the tip stands on its end', () => {
  for (let k = 0; k < roots.length; k++) { const p = Array.from({ length: 9 }, (_, i) => at(out, 9 * k + i)), w = roots[k].wide
    assert.ok(Math.abs(far(p[0], p[2]) - 2 * w) < 1e-6, 'full width at the lid'); assert.ok(Math.abs(far(p[1], p[4]) - 1.6 * w) < 1e-6, 'width at half length'); assert.ok(far(p[6], p[1]) < 1e-7 && far(p[8], p[4]) < 1e-7, 'the tip has no gap') }
})
test('root, bow point and tip give the same bent line for a renderer that makes the ribbons itself', () => {
  for (let k = 0; k < roots.length; k++) { const [a, b, c] = [0, 1, 2].map((i) => at(bows, 3 * k + i)), half = [0, 1, 2].map((i) => 0.25 * a[i] + 0.5 * b[i] + 0.25 * c[i]), mid = [0, 1, 2].map((i) => (out[27 * k + 3 + i] + out[27 * k + 12 + i]) / 2)
    assert.ok(far(half, mid) < 1e-6); assert.ok(far(a, c) > 0.0008 && far(a, c) < 0.0085, 'length without make-up (8 to 10 mm is usual)') }
})
test('the roots go with the lids: a blink brings the upper line down to the lower one', () => {
  const line = (upper) => { const list = roots.map((r, k) => [r, k]).filter(([r]) => r.upper === upper && r.s === 0 && r.t > 0.4 && r.t < 0.6); return list.reduce((sum, [, k]) => sum + bows[9 * k + 1], 0) / list.length }
  const open = line(1) - line(0); assert.ok(open > 0.008 && open < 0.0125, 'open ' + open)
  reflex.blink(0.4); run(24); drawLashes(face, roots, out, bows); const shut = line(1) - line(0); assert.ok(Math.abs(shut) < 0.0012, 'the edges meet and do not run into each other: ' + shut)
})
