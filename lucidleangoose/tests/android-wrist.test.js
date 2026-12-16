import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { crowdProgram } from '../src/engine/characters/person-field.js'
import { regionDistance } from '../src/engine/field-sample.js'

test('Both android hands stay joined to the wrists along a flexed forearm', () => {
  const { program, slots } = crowdProgram('near', 1)
  for (const [side, sign] of [['l', 1], ['r', -1]]) {
    const key = 'p0_' + side
    const arm = slots[0].groups.find(g => g.part === 'ShellArm' + side.toUpperCase())
    assert.equal(arm.shapes, 4)
    const wrist = new Vector3(0.26 * sign, 0.94, 0.21)
    const hand = new Vector3(0.21 * sign, 0.94, 0.365)
    program.signals[key + 'Elbow'] = [0.34 * sign, 0.94, -0.04]
    program.signals[key + 'Wrist'] = wrist.toArray()
    program.signals[key + 'Hand'] = hand.toArray()
    program.update()
    for (let i = 0; i <= 16; ++i)
      assert.ok(regionDistance(arm.group, wrist.clone().lerp(hand, i / 16)) < 0, side + ' gap at ' + i + '/16')
  }
})
