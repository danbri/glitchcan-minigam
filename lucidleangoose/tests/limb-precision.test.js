import assert from 'node:assert/strict'
import test from 'node:test'
import { limbFK, limbIK } from '../src/engine/characters/whole-body.js'

const limb = {
  name: 'arm',
  attach: [0, 0, 0],
  side: 1,
  abduct: { lo: -1.3, hi: 1.9 },
  segments: [
    { length: 0.7, rest: 0, lo: -1.4, hi: 2.9, splay: 0.02 },
    { length: 0.6, rest: 0.7, lo: 0, hi: 2.6 },
    { length: 0.3, rest: 0, lo: -1.4, hi: 1.3 },
  ],
}
const pose = Object.freeze({ arm0: 0.4, arm1: 0.7, arm2: -0.2, arma: 0.45 })
const target = limbFK(limb, pose)
const end = pose.arm0 + pose.arm1 + pose.arm2

test('fine IK refines past the default tolerance without a previous pose', () => {
  const normal = limbIK(limb, target, end)
  const fine = limbIK(limb, target, end, { fine: true })

  assert.ok(normal.error < 0.02)
  assert.ok(fine.error < 0.00025)
  assert.ok(fine.error < normal.error)
  assert.ok(fine.iterations > normal.iterations)
  assert.equal(fine.reused, false)
})

test('a valid previous pose saves work and is left intact', () => {
  const previous = Object.freeze({ ...pose })
  const tracked = limbIK(limb, target, end, { fine: true, previous })

  assert.equal(tracked.reused, true)
  assert.equal(tracked.iterations, 0)
  assert.equal(tracked.error, 0)
  assert.deepEqual(previous, pose)
  assert.notStrictEqual(tracked.angles, previous)
})

test('IK falls back to fresh seeds for a moved target or an invalid previous pose', () => {
  const raised = limbFK(limb, { ...pose, arm0: 1.9, arma: 1.5 })
  const raisedEnd = 1.9 + pose.arm1 + pose.arm2
  const fresh = limbIK(limb, raised, raisedEnd, { fine: true })
  const tracked = limbIK(limb, raised, raisedEnd, { fine: true, previous: pose })
  const invalid = limbIK(limb, raised, raisedEnd, {
    fine: true, previous: { ...pose, arm2: NaN },
  })

  assert.ok(fresh.error < 0.00025)
  assert.equal(tracked.reused, false)
  assert.deepEqual(tracked.angles, fresh.angles)
  assert.ok(tracked.iterations > fresh.iterations)
  assert.deepEqual(invalid, fresh)
})

test('IK enforces the bend and joint limits with a previous pose outside them', () => {
  const previous = Object.freeze({ arm0: -10, arm1: -15, arm2: 20, arma: -5 })
  const { angles, clamped } = limbIK(limb, [8, 8, 8], end, {
    fine: true, bend: 0.9, previous,
  })

  assert.equal(clamped, true)
  assert.ok(angles.arm1 >= 0.9)
  for (const [joint, { lo, hi }] of Object.entries({
    arm0: limb.segments[0], arm1: limb.segments[1], arm2: limb.segments[2], arma: limb.abduct,
  })) {
    assert.ok(angles[joint] >= lo && angles[joint] <= hi, joint)
  }
})
