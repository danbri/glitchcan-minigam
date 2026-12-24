import test from 'node:test'
import assert from 'node:assert/strict'
import { EASE, SHRUG, pickingFace } from '../src/engine/ana/pick-face.js'
import { SURE } from '../src/engine/ana/dance-face.js'
const rest = { levatorAnguli: [0.1, 0.2], corrugator: 0.05 }, run = (face, secs, now) => { for (let t = 0; t < secs; t += 1 / 30) face.step(1 / 30, now) }
test('she smiles within a second after she has the apple, and the smile goes slowly', () => {
  const face = pickingFace(rest); run(face, 5, {}); assert.ok(Math.abs(face.glad - EASE) < 0.01); run(face, 1, { has: true }); assert.ok(face.glad > 0.9); run(face, 1, {}); assert.ok(face.glad > EASE + 0.2)
  run(face, 0.0001, {}); const pull = face.resting.levatorAnguli; assert.ok(pull[0] > 0.3 && pull[1] <= SURE.levatorAnguli[1])
})
test('an apple that gets away gives a short shrug of the mouth and no sad corners', () => {
  const face = pickingFace(rest); run(face, 0.7, { away: true }); assert.ok(face.shrug > 0.9); assert.ok(!face.resting.depressorAnguli); assert.ok(face.resting.orisInner[0] > 0.2); run(face, 4, {}); assert.ok(face.shrug < 0.05)
})
test('all pulls are finite, from 0 to 1, for both sides', () => {
  const face = pickingFace(rest); for (const now of [{}, { has: true }, { away: true }]) { run(face, 0.6, now); for (const [id, v] of Object.entries(face.resting)) assert.ok(v.length === 2 && v.every((x) => x >= 0 && x <= 1), id) } assert.ok(Object.keys(SHRUG).length > 4)
})
