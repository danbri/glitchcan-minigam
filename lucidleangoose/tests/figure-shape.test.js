import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { adults, greeting, handFrame, landmarks } from '../scripts/fields/greeting.mjs'
import { sitters } from '../scripts/fields/sitters.mjs'
import { bipedLengths } from '../src/engine/characters/biped.js'
import { compileField } from '../src/engine/field-program.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'

const point = p => new Vector3(...p)
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('four more adults keep their limb lengths and individual frame in all four layers', () => {
  assert.equal(new Set(sitters.map(a => a.height)).size, 4)
  for (const adult of sitters) {
    const { limbs } = landmarks(adult)
    const lengths = bipedLengths(adult.height, adult.build)
    for (const [joint, width] of [['hip', 'hips'], ['shoulder', 'shoulders']]) {
      close(limbs[1][joint][0] - limbs[0][joint][0], adult.frame[width])
    }
    for (const limb of limbs) {
      const length = (a, b) => point(limb[a]).distanceTo(point(limb[b])) * adult.height
      close(length('shoulder', 'elbow'), lengths.upperArm)
      close(length('elbow', 'wrist'), lengths.foreArm)
      close(length('hip', 'knee'), lengths.thigh)
      close(length('knee', 'ankle'), lengths.shin)
    }
    for (const layer of ['skeleton', 'muscle', 'fat', 'surface']) {
      const doc = greeting(layer, [adult])
      assert.equal(doc.armLift, undefined)
      const { groups } = compileField(doc)
      assert.ok(groups.length > 0)
      for (const g of groups) assert.ok([...g.min, ...g.max].every(Number.isFinite))
    }
  }
})

test('raising the hand leaves the pelvis and stance in place on either build', () => {
  assert.throws(() => greeting('surface', adults.map(a => ({ ...a, raised: true }))), /one moving arm/)
  for (const adult of adults) {
    const start = landmarks({ ...adult, raised: false })
    const end = landmarks({ ...adult, raised: true })
    for (const i of [0, 1]) {
      for (const key of ['hip', 'knee', 'ankle']) assert.deepEqual(start.limbs[i][key], end.limbs[i][key])
    }
    assert.ok(end.limbs[0].wrist[1] > start.limbs[0].wrist[1])
    assert.ok(greeting('surface', [{ ...adult, raised: true }]).armLift)
  }
})

test('the chest profile changes the surface without moving bones or changing stature', () => {
  const adult = adults[1]
  const other = { ...adult, tissue: { ...adult.tissue, breast: 0.012 } }
  assert.deepEqual(greeting('skeleton', [adult]), greeting('skeleton', [other]))
  const [x, y] = landmarks(adult).neck
  const start = point([x + 0.043, y - 0.106, 0.18]).multiplyScalar(adult.height)
  start.x += adult.x
  const ray = new Ray(start, new Vector3(0, 0, -1))
  const depth = a => intersectField(compileField(greeting('surface', [a])), ray).distance
  assert.ok(depth(other) - depth(adult) > 0.015)
})

test('the calf control changes the lower leg while keeping the thigh and tendon fixed', () => {
  const adult = sitters[1]
  const other = { ...adult, tissue: { ...adult.tissue, calf: 0.85 } }
  const leg = a => compileField(greeting('muscle', [a])).groups.find(g => g.shapes[0].layerId.endsWith('_LegR')).shapes
  const a = leg(adult), b = leg(other)
  const changed = a.filter((shape, i) => !shape.size.equals(b[i].size))
  const { knee, ankle } = landmarks(adult).limbs[0]
  assert.equal(changed.length, 2)
  for (const shape of changed) {
    const y = shape.center.y / adult.height
    assert.ok(y < knee[1] && y > ankle[1])
  }
})

test('turning either palm preserves distances between hand landmarks', () => {
  for (const side of [-1, 1]) for (const [up, free] of [[true, false], [false, false], [false, true]]) {
    const hand = handFrame([0.2, 0.61, 0.13], side, up, free)
    const pins = [[0, 0, 0], [0.022, 0.049, 0.002], [-0.017, 0.103, 0.018], [0.04, 0.06, 0.011]]
    for (const a of pins) for (const b of pins) {
      close(point(hand(...a)).distanceTo(point(hand(...b))), point(a).distanceTo(point(b)))
    }
  }
})

test('the surface covers the ends of radius and ulna at all four wrists', () => {
  const surface = compileField(greeting('surface'))
  const arms = compileField(greeting('skeleton')).groups.filter(g => g.shapes[0].layerId.includes('_Arm'))
  assert.equal(arms.length, 4)
  for (const arm of arms) for (const bone of arm.shapes.slice(1, 3)) {
    for (let i = 0; i < 32; i++) {
      const y = (i + 0.5) / 16 - 1, r = Math.sqrt(1 - y * y), a = i * 2.399963
      const dir = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
      const tip = bone.b.clone().addScaledVector(dir, bone.size.z)
      assert.ok(sampleField(surface, tip) < -0.001, bone.layerId)
    }
  }
})
