import test from 'node:test'
import assert from 'node:assert/strict'
import { BASKET as b, RADIUS as r, inside, stepFruit } from '../src/engine/fruit-contact.js'

function apple(x = 0, z = 0, y = 1.12) {
  return { p: [b.x + x, y, b.z + z], v: [0, 0, 0], state: 'free' }
}

function advance(fruits, frames) {
  for (let i = 0; i < frames; i++) stepFruit(fruits, 1 / 60)
}

test('containment requires the whole sphere to clear the base, taper and rim', () => {
  const basket = { ...b, x: -1, z: 2 }
  const fits = (height, offset = 0) => inside([basket.x, height, basket.z + offset], basket)
  assert.ok(fits(b.bottom + r))
  assert.ok(fits(b.top - r))
  assert.ok(!fits(b.bottom + r - 0.001))
  assert.ok(!fits(b.top - r + 0.001))
  assert.ok(!fits(b.bottom + r, 0.097))
  assert.ok(fits(b.top - r, 0.097))
  assert.ok(!fits(b.top - r, b.radius - r))
})

test('six offset or repeated drops roll apart and settle inside the basket', () => {
  for (const repeated of [false, true]) {
    const fruits = []
    for (let i = 0; i < 6; i++) {
      fruits.push(repeated ? apple() : apple((i % 3 - 1) * 0.055, i < 3 ? -0.055 : 0.055))
      advance(fruits, 39)
    }
    advance(fruits, 120)
    for (const a of fruits) {
      assert.ok(inside(a.p))
      assert.ok(Math.hypot(...a.v) < 0.001)
      for (const other of fruits) {
        if (a === other) continue
        const distance = Math.hypot(...a.p.map((v, axis) => v - other.p[axis]))
        assert.ok(distance > 2 * r - 1e-5)
      }
    }
  }
})

test('a missed drop falls under gravity and rolls to rest on the ground', () => {
  const a = apple(-0.4)
  a.v[2] = 0.25
  stepFruit([a], 0.1)
  assert.ok(a.v[1] < -0.96 && a.v[1] > -0.99)
  assert.ok(a.p[1] < 1.08 && a.p[1] > 1.06)
  advance([a], 150)
  assert.ok(!inside(a.p))
  assert.equal(a.p[1], r)
  assert.ok(a.p[2] > b.z + 0.12)
  assert.ok(Math.hypot(...a.v) < 0.001)
})

test('the rounded rim rebounds a vertical drop inward or outward on opposite flanks', () => {
  for (const side of [-1, 1]) {
    const a = apple(b.radius + b.rim + side * 0.01)
    for (let i = 0; i < 90 && a.v[1] <= 0; i++) stepFruit([a], 1 / 240)
    assert.ok(a.v[1] > 0)
    assert.ok(a.v[0] * side > 0.1)
    assert.ok(a.p[1] > b.top + r)
    advance([a], 120)
    assert.equal(inside(a.p), side < 0)
  }
})

test('the underside and outer wall stop an apple approaching from outside', () => {
  const below = apple(0, 0, b.bottom - 0.07)
  below.v[1] = 2
  const side = apple(b.radius + 0.08, 0, b.top - 0.08)
  side.v[0] = -3
  stepFruit([below, side], 1 / 30)
  assert.ok(below.p[1] < b.bottom - r && below.v[1] < 0)
  assert.ok(side.p[0] > b.x + b.radius && side.v[0] > 0)
})

test('held fruit can push a loose apple, and tree fruit stays out of the solver', () => {
  const held = { ...apple(-0.07), state: 'held', v: [0.5, 0, 0] }
  const tree = { ...apple(0.03), state: 'tree' }
  const before = structuredClone([held, tree])
  const loose = apple()
  stepFruit([held, loose, tree], 1 / 60)
  assert.deepEqual([held, tree], before)
  assert.ok(loose.p[0] > b.x + 0.008 && loose.v[0] > 0.45)
  assert.equal(loose.state, 'free')
})
