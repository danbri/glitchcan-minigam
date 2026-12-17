import test from 'node:test'
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

function until(game, condition, label) {
  for (let frame = 0; frame < 8 * delivery.hz; frame++) {
    if (condition()) return
    game.step()
  }
  assert.fail(label)
}

function motion({ position, rotation, velocity, angularMomentum }) {
  return [position.slice(), rotation.slice(), velocity.slice(), angularMomentum.slice()]
}

function assertUnloaded(game, rack) {
  assert.deepEqual(motion(game.parcel), rack)
  assert.equal(game.parcel.forceN, 0)
  assert.equal(game.shot, 0)
  assert.equal(game.launch, null)
}

function startReach(game) {
  assert.equal(game.phase, 'rack')
  assert.equal(game.parcel.state, 'ready')
  assert.equal(game.cue, false)
  assert.equal(game.rounds, 1)
  const rack = motion(game.parcel)
  game.step()
  assertUnloaded(game, rack)
  assert.equal(game.fire(), true)
  assert.equal(game.phase, 'reach')
  return rack
}

function grasp(game, rack, wait) {
  const initialGap = game.parcel.gap
  until(game, () => {
    assert.equal(game.phase, 'reach')
    assert.equal(game.parcel.state, 'ready')
    assertUnloaded(game, rack)
    return game.cue
  }, 'Waiting for the hand to reach the rack cue')
  assert.ok(game.parcel.gap < initialGap)
  for (let i = 0; i < wait; i++) {
    game.step()
    assert.equal(game.phase, 'reach')
    assert.equal(game.parcel.state, 'ready')
    assertUnloaded(game, rack)
  }

  assert.equal(game.cue, true)
  assert.equal(game.fire(), true)
  assert.equal(game.phase, 'grasp')
  assert.equal(game.fire(), false)
  let closing = false
  until(game, () => {
    assertUnloaded(game, rack)
    if (game.phase === 'ready') return true
    assert.equal(game.phase, 'grasp')
    assert.equal(game.parcel.state, 'ready')
    if (game.grasp > 0 && game.grasp < 1) closing = true
    return false
  }, 'Waiting for the rack grasp to close')
  assert.ok(closing)
  assert.equal(game.parcel.state, 'held')
}

function finishThrow(game, rack, hit) {
  until(game, () => {
    assert.equal(game.phase, 'ready')
    assert.equal(game.parcel.state, 'held')
    assertUnloaded(game, rack)
    return game.cue === hit
  }, `Waiting to throw ${hit ? 'on' : 'off'} the delivery cue`)

  assert.equal(game.fire(), true)
  assert.equal(game.phase, 'swing')
  assert.equal(game.shot, 1)
  assert.equal(game.fire(), false)
  const phases = new Set()
  let peakForce = 0
  until(game, () => {
    phases.add(game.phase)
    if (game.phase === 'swing') peakForce = Math.max(peakForce, game.parcel.forceN)
    return game.phase === 'done'
  }, 'Waiting for the one-round delivery to finish')
  assert.deepEqual([...phases], ['swing', 'air', 'return', 'done'])
  assert.ok(peakForce > 0)
  assert.notDeepEqual(motion(game.parcel), rack)
  assert.equal(game.results.length, 1)
  assert.equal(game.results[0].hit, hit)
  assert.equal(game.score, hit ? 1 : 0)
  assert.equal(game.fire(), false)
}

test('early grasp is refused with the parcel still on the rack, and a new game can pick it up', () => {
  const game = createDelivery({ fromRack: true })
  const rack = startReach(game)
  assert.equal(game.cue, false)
  assert.equal(game.fire(), true)
  assert.equal(game.phase, 'miss')
  assert.equal(game.fire(), false)
  const tick = game.tick
  game.step()
  assert.equal(game.tick, tick)
  assert.equal(game.parcel.state, 'ready')
  assertUnloaded(game, rack)
  assert.equal(game.results.length, 0)

  const restart = createDelivery({ fromRack: true })
  grasp(restart, startReach(restart), 0)
})

test('even perfectly aligned load sites cannot pick up a case without thumb contact', () => {
  const game = createDelivery({ fromRack: true })
  const rack = startReach(game)
  until(game, () => game.cue, 'Waiting for alignment')
  // Recess the thumb pad by 4 mm. The four other digits are unchanged.
  const pad = game.hand.links.find(link => link.id === 'thumbTip')
  pad.r1 -= .004
  pad.r2 -= .004
  assert.ok(game.fire())
  until(game, () => game.phase !== 'grasp', 'Waiting for a failed grasp')
  assert.ok(game.parcel.gap < .002)
  assert.equal(game.touch.mask, 15)
  assert.equal(game.touch.secure, false)
  assert.equal(game.phase, 'miss')
  assertUnloaded(game, rack)
})

for (const wait of [0, 30, 100, 235]) {
  test(`rack pickup and on-cue throw succeed after waiting ${wait} ticks at the reach cue`, () => {
    const game = createDelivery({ fromRack: true })
    const rack = startReach(game)
    grasp(game, rack, wait)
    finishThrow(game, rack, true)
  })
}

test('a closed rack grasp can throw and miss outside the delivery cue', () => {
  const game = createDelivery({ fromRack: true })
  const rack = startReach(game)
  grasp(game, rack, 0)
  finishThrow(game, rack, false)
})
