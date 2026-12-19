import test from 'node:test'
import assert from 'node:assert/strict'
import { walkCoat } from '../scripts/coat-clearance.mjs'
import { bodyParams, J, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { coatClearance } from '../src/engine/characters/person-field.js'

test('the coat clears both sleeves and hands through a turn and a stop', () => {
  for (const [seed, hz, route] of [
    [10, 90, { stop:true }], [2, 60, { turn:true, stop:true }], [28, 72, { range:true, turn:true }],
  ]) {
    const row = walkCoat(seed, hz, route)
    assert.equal(row.frames, hz * (route.stop ? 3 : 2))
    assert.equal(row.falls, 0)
    assert.equal(row.overlaps, 0, JSON.stringify(row))
    assert.ok(row.minMm.every(gap => gap > 1), JSON.stringify(row))
  }
})

test('a swinging hem widens only the outside arm and releases both arms for other tasks', () => {
  const body = bodyParams(234)
  const pose = state => {
    const points = new Float32Array(JOINT_COUNT * 3)
    poseInto(points, body, { phase:.32, walk:1, speed:1.15, ...state })
    return points
  }
  const fit = { handClearance:coatClearance(body), freeHands:1 }
  const neutral = pose(fit)
  const outside = pose({ ...fit, hemSide:.04 })
  assert.ok(outside[3*J.lWrist] > neutral[3*J.lWrist] + .03)
  const right = 3*J.rShoulder
  assert.deepEqual(outside.slice(right), neutral.slice(right))
  for (const task of ['carry','sit','talk','browse']) {
    const action = { [task]:1 }
    assert.deepEqual(pose({ ...fit, ...action, hemSide:.04, freeHands:0 }), pose(action))
  }
})
