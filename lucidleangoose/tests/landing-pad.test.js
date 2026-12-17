import test from 'node:test'
import assert from 'node:assert/strict'
import { landingOnPad } from '../src/engine/characters/landing-pad.js'

const pad = [0, 0, 0]

test('a rotating bottom can reach a deck even as the centre rises', () => {
  const hit = landingOnPad([0,.10,0],[0,.12,0],.14,pad,pad,1,.5,.08)
  assert.ok(hit.hit)
  assert.ok(Math.abs(hit.fraction-.5)<1e-12)
  assert.equal(landingOnPad([0,.12,0],[0,.10,0],.08,pad,pad,1,.5,.14),null)
})
const onFixedPad = (from, to) => landingOnPad(from, to, 0.25, pad, pad, 1, 0.5)

test('a landing can occur during the step or at either endpoint', () => {
  assert.deepEqual(onFixedPad([0.5, 0.5, -0.25], [0.5, 0, -0.25]),
    { fraction: 0.5, x: 0.5, z: -0.25, hit: true })
  assert.deepEqual(onFixedPad([0, 0.25, 0], [0, 0, 0]), { fraction: 0, x: 0, z: 0, hit: true })
  assert.deepEqual(onFixedPad([0, 0.5, 0], [0, 0.25, 0]), { fraction: 1, x: 0, z: 0, hit: true })
})

test('stationary, rising and already submerged parcels do not land on a fixed pad', () => {
  for (const [from, to] of [[0.25, 0.25], [0.125, 0.5], [0.25, 0.5], [0.125, 0], [0.75, 0.5]]) {
    assert.equal(onFixedPad([0, from, 0], [0, to, 0]), null)
  }
})

test('landing uses relative vertical motion and interpolates the pad and parcel positions', () => {
  const start = [-2, 0, 1]
  const end = [2, 1.5, -1]
  assert.deepEqual(landingOnPad([-1, 0.75, 2], [0, 1.25, -1], 0.25, start, end, 1, 0.5),
    { fraction: 0.5, x: -0.5, z: 0.5, hit: true })
  assert.equal(landingOnPad([0, 0.5, 0], [0, 0, 0], 0.25, pad, [0, -1, 0], 1, 0.5), null)
  assert.equal(landingOnPad([0, 0.25, 0], [1, -0.75, 0], 0.25, pad, [0, -1, 0], 1, 0.5), null)
})

test('the footprint is inclusive and checks the parcel centre at the crossing', () => {
  for (const [x, z, hit] of [[1, -0.5, true], [-1, 0.5, true], [1.001, 0, false], [0, -0.501, false]]) {
    assert.deepEqual(onFixedPad([x, 0.75, z], [x, -0.25, z]), { fraction: 0.5, x, z, hit })
  }
  assert.deepEqual(onFixedPad([3, 0.75, 0], [0, -0.25, 0]), { fraction: 0.5, x: 1.5, z: 0, hit: false })
  assert.deepEqual(onFixedPad([0, 0.5, 0], [3, -0.5, 0]), { fraction: 0.25, x: 0.75, z: 0, hit: true })
})
