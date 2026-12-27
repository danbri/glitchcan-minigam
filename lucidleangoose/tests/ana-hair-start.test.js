// The hair of Ana comes from a worker (src/engine/ana/hair-worker.js): it must be the same hair, to the last bit. Lessons: skill faces, "The start of the page".
import test from 'node:test'
import assert from 'node:assert/strict'
import { ANA, readFaceFile, restingFace } from '../scripts/hair-model.mjs'
import { Motion, Volume, fieldsOf } from '../docs/studies/faces/hair.js'
import { buffersIn, makeHair, openFace, openFields, openHair, packFace, packFields, packHair, warmUp } from '../docs/studies/faces/hair-made.js'

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], fields = () => fieldsOf(readFaceFile('ana.hair.bin'))
/** All numbers of a head of hair, without the functions. */
const numbers = (hair) => structuredClone(packHair(hair))
/** Ten steps with a head that moves. */
const moved = (motion) => { for (let k = 0; k < 10; k++) { const H = I.slice(); H[13] = 0.002 * Math.sin(k); motion.step(1 / 60, H, I) } return Float32Array.from(motion.out) }

for (const level of ['phone', 'near']) {
  test(level + ': the hair from the worker is the hair that the page makes', () => {
    const face = restingFace(), at = fields(), want = makeHair(ANA, face, at, level), sent = structuredClone({ face: packFace(face), fields: packFields(at) }) // as in hair-maker.js
    const back = packHair(makeHair(ANA, openFace(sent.face), openFields(sent.fields), level)), got = openHair(structuredClone(back, { transfer: buffersIn(back) }), ANA, face, at)
    assert.deepStrictEqual(numbers(got), numbers(want)); assert.equal(got.g.chest, at.chest, 'the hair and the page have one form of the chest, so another shirt reaches the hair')
    assert.deepEqual(moved(got.motion), moved(want.motion)); got.volume.light([[0.4, 0.8, 0.4], [-0.4, 0.3, -0.8]]); want.volume.light([[0.4, 0.8, 0.4], [-0.4, 0.3, -0.8]]); assert.deepEqual(got.volume.data, want.volume.data)
  })
}
test('the light of the sky from the worker is the light that the first picture makes', () => {
  const { g, volume } = makeHair(ANA, restingFace(), fields(), 'phone'), one = new Volume(g), lights = [[0.4, 0.8, 0.4], [-0.4, 0.3, -0.8]]; one.fill(g.rest); one.light(lights); volume.light(lights); assert.deepEqual(volume.data, one.data)
})
test('the first steps before the picture change nothing', async () => {
  const { g, volume } = makeHair(ANA, restingFace(), fields(), 'phone'), a = new Motion(g), b = new Motion(g), one = new Volume(g), lights = [[0.4, 0.8, 0.4], [-0.4, 0.3, -0.8]]
  await warmUp(a, volume, { least: 3, most: 3 }); assert.deepEqual(a.x, b.x); assert.equal(a.time, 0); assert.deepEqual(moved(a), moved(b)); one.fill(g.rest); one.light(lights); volume.light(lights); assert.deepEqual(volume.data, one.data)
})
