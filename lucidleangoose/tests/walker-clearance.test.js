import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { J } from '../src/engine/characters/gait.js'
import { swivelArm } from '../src/engine/characters/arm-clearance.js'
import { trial } from '../scripts/carriers/stride.mjs'
import { measureFreeClearance } from '../scripts/carriers/free-clearance.mjs'

const cast = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const joint = (pose, id) => pose.slice(3 * J[id], 3 * J[id] + 3)
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

test('free elbow swivel moves both elbows outward and preserves the chain about the reach axis', () => {
  const { series } = trial(cast[0], { free: true, kg: 0, record: true })
  for (const { joints, tips } of series) for (const side of [1, -1]) {
    const prefix = side > 0 ? 'l' : 'r'
    const tip = tips[side > 0 ? 0 : 1].slice()
    const pose = joints.slice()
    const chain = () => [joint(pose, prefix+'Shoulder'), joint(pose, prefix+'Elbow'), joint(pose, prefix+'Wrist'), tip.slice()]
    const before = chain()
    swivelArm(pose, tip, side, .8)
    const after = chain()
    assert.deepEqual(after[0], before[0])
    assert.deepEqual(after[2], before[2])
    assert.ok(side * (after[1][0] - before[1][0]) > 0)
    for (let i = 0; i < 4; i++) for (let j = i+1; j < 4; j++)
      assert.ok(Math.abs(distance(before[i], before[j]) - distance(after[i], after[j])) < 1e-6)
  }
})

test('the measured fit clears both arms at held-out speeds while preserving footing and loaded grips', () => {
  const fitted = cast.filter(p => p.swingFit)
  assert.ok(fitted.length > 0 && fitted.length < cast.length)
  for (const shape of fitted) {
    const original = { ...shape, swingFit: null }
    const carry = { kg: 10, record: true }
    assert.deepEqual(trial(shape, carry).series, trial(original, carry).series)
    for (const speed of [.9, 1.4]) {
      const settings = { speed, free: true, kg: 0, record: true, compliance: 1.65 }
      const before = trial(original, settings).series
      const after = trial(shape, settings).series
      const { regions } = measureFreeClearance(shape, { series: after, frameStride: 18, vertexStride: 8 })
      for (const region of regions) {
        assert.equal(region.framesWithOverlap, 0, shape.name)
        assert.ok(region.minLateralMm > 0, shape.name)
      }
      for (let i = 0; i < after.length; i++) {
        assert.equal(after[i].left, before[i].left)
        assert.equal(after[i].right, before[i].right)
        for (const name of ['pelvis','lAnkle','rAnkle','lToe','rToe'])
          assert.deepEqual(joint(after[i].joints, name), joint(before[i].joints, name))
      }
    }
  }
  const control = cast.find(p => p.name === 'VII')
  const { regions } = measureFreeClearance({ ...control, swingFit: null }, { frameStride: 24, vertexStride: 8 })
  assert.ok(regions.every(r => r.framesWithOverlap > 0))
  const hands = measureFreeClearance(control, { hands: true, frameStride: 24, vertexStride: 4 })
  assert.equal(hands.regions.length, 2)
  assert.ok(hands.regions.every(r => r.part === 'palmAndFingers' && r.minLateralMm > 0))
})
