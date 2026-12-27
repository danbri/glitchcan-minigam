import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deckGrip, movingSupports } from '../src/engine/moving-support.js'

function deck(x = 10) {
  return {
    x,
    y: 2,
    z: -4,
    yaw: Math.PI / 2,
    vx: 1,
    vy: 0.25,
    vz: -2,
    omega: 0.5,
    halfWidth: 1,
    halfLength: 3,
  }
}

test('a rotated deck supports feet inside its edges and within vertical reach', () => {
  const supports = movingSupports()
  supports.add('deck', deck())
  // The long axis points east after a quarter turn about +Y.
  for (const sign of [-1, 1]) {
    assert.equal(supports.sample({ x: 10 + 3 * sign, y: 2, z: -4 }).id, 'deck')
    assert.equal(supports.sample({ x: 10 + 3.01 * sign, y: 2, z: -4 }), null)
    assert.equal(supports.sample({ x: 10, y: 2, z: -4 + 1.01 * sign }), null)
    const foot = { x: 10, y: 2 + 0.15 * sign, z: -4 }
    assert.equal(supports.sample(foot), null)
    assert.equal(supports.sample(foot, 0.2).y, 2)
  }
})

test('the velocity at a planted foot includes rotation about the moving deck centre', () => {
  const supports = movingSupports()
  const surface = deck()
  supports.add('deck', surface)
  assert.equal(supports.get('deck'), surface)
  const foot = { x: 12, y: 2.04, z: -4.5 }
  const hit = supports.sample(foot)
  assert.ok(Math.abs(hit.localX - 0.5) < 1e-10)
  assert.ok(Math.abs(hit.localZ - 2) < 1e-10)
  // omega cross (2, 0, -0.5) adds (-0.25, 0, -1) m/s.
  assert.deepEqual([hit.vx, hit.vy, hit.vz], [0.75, 0.25, -3])
  supports.load('paw', hit)
  Object.assign(surface, { x: 20, yaw: 0, vx: 4 })
  assert.equal(supports.sample(foot), null)
  assert.equal(supports.sample({ x: 20, y: 2, z: -4 }).vx, 4)
  const moved = supports.anchor('paw')
  assert.ok(Math.abs(moved.x - 20.5) < 1e-10)
  assert.ok(Math.abs(moved.z + 2) < 1e-10)
  assert.equal(moved.vx, 5)
})

test('deck grip matches the surface speed only with enough traction', () => {
  const body = { mass: 2, vx: 1, vz: 1 }
  const hit = { vx: 4, vz: -3 }
  assert.deepEqual(deckGrip(hit, body, 0, 1), { x: 0, z: 0 })
  assert.deepEqual(deckGrip(hit, body, 10, 0.5), { x: 3, z: -4 })
  assert.deepEqual(deckGrip(hit, body, 20, 1), { x: 6, z: -8 })
})

test('a deck resists eviction until every rider has stepped off or transferred', () => {
  const supports = movingSupports()
  const a = deck(),
    b = deck(20)
  supports.add('a', a)
  supports.add('b', b)
  const hit = supports.sample(a)
  supports.load('walker', hit)
  supports.load('dog', hit)
  assert.equal(supports.evict('a'), false)
  assert.equal(supports.get('a'), a)
  supports.release('walker')
  assert.equal(supports.evict('a'), false)
  supports.load('dog', supports.sample(b))
  assert.equal(supports.evict('a'), true)
  assert.equal(supports.get('a'), undefined)
  assert.equal(supports.evict('b'), false)
  supports.release('dog')
  assert.equal(supports.evict('b'), true)
})

test('physical removal reports the riders once and leaves no stale support or load', () => {
  const supports = movingSupports()
  const surface = deck()
  supports.add('deck', surface)
  const hit = supports.sample(surface)
  supports.load('dog', hit)
  supports.load('walker', hit)
  supports.load('dog', hit)
  assert.deepEqual(supports.remove('deck').sort(), ['dog', 'walker'])
  assert.equal(supports.get('deck'), undefined)
  assert.equal(supports.sample(surface), null)
  assert.equal(supports.anchor('dog'), null)
  supports.add('deck', deck())
  assert.equal(supports.load('dog', hit), false)
  assert.equal(supports.evict('deck'), true)
})
