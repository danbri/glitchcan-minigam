// The lamp of the studio goes with a viewer who walks round her (light.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { STUDIO, carried } from '../src/engine/ana/light.js'

test('the lamp stands still in the usual views, is never behind her, and does not jump', () => {
  const lamp = Math.atan2(STUDIO.sun.to[0], STUDIO.sun.to[2]), k = STUDIO.along, turn = (v) => lamp + carried(lamp, v, k), apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, Math.cos(a - b))))
  assert.equal(carried(lamp, lamp + 0.9, k), 0); assert.equal(carried(lamp, lamp - 1.1, k), 0)
  let last = turn(0); for (let v = 0; v < 13; v += 0.01) { const now = turn(v); assert.ok(apart(now, v) <= k + 1e-6); assert.ok(apart(now, last) < 0.03, 'no jump at ' + v); last = now }
})
