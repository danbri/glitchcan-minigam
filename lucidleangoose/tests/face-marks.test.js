// The colours of the head go with the moved skin (src/engine/ana/face-marks.js): with a one-sided smile, points of the lips find their place at rest again.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { MARKS, atRest, chooseMarks, moveMarks } from '../src/engine/ana/face-marks.js'
import { ANA_FACE } from '../scripts/layers/ana-face.mjs'
const get = (f) => { const b = readFileSync(new URL('../docs/studies/faces/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }

test('lip points under a one-sided smile go back to rest', () => {
  const face = new Face(unpack(get('face.bin')), unpack(get('ana.bin')), ANA_FACE), eyes = face.eyes.map((e) => e.at), origin = [0, 1, 2].map((k) => (eyes[0][k] + eyes[1][k]) / 2)
  const marks = chooseMarks(face.rest, face.n, (i) => face.common.a.part[i] === 0, eyes, origin), out = new Float32Array(8 * MARKS); assert.equal(marks.length, MARKS); assert.equal(new Set(marks).size, MARKS)
  moveMarks(out, marks, face.rest, face.rest, origin); assert.equal(out[3], 0)
  // The movement itself, made here so that the test does not depend on the muscles: the right corner goes 9 mm out and 4 mm up.
  const pos = Float32Array.from(face.rest); for (let i = 0; i < face.n; i++) { const p = [0, 1, 2].map((k) => 1000 * (face.rest[3 * i + k] - origin[k])), w = Math.exp(-((p[1] + 73) ** 2 + (p[2] - 25) ** 2) / 500); pos[3 * i + 1] += 0.004 * w; pos[3 * i + 2] += 0.009 * w }
  moveMarks(out, marks, face.rest, pos, origin); assert.equal(out[3], 1); let before = 0, after = 0, n = 0
  for (const [a, b] of face.pair) for (const i of [a, b]) { const now = [0, 1, 2].map((k) => 1000 * (pos[3 * i + k] - origin[k])), was = [0, 1, 2].map((k) => 1000 * (face.rest[3 * i + k] - origin[k])), back = atRest(out, now); before += Math.hypot(...now.map((v, k) => v - was[k])); after += Math.hypot(...back.map((v, k) => v - was[k])); n++ }
  assert.ok(after / n < 1.2 && after < 0.35 * before, `mean error ${(before / n).toFixed(2)} -> ${(after / n).toFixed(2)} mm`)
})
