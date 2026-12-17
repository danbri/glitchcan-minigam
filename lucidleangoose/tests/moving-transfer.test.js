import test from 'node:test'
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'
import { railFeed } from '../src/worlds/delivery-rack.js'

function until(game, condition, label) {
  for (let frame = 0; frame < 4 * delivery.hz && !condition(); frame++) game.step()
  assert.ok(condition(), label)
}

function startGrasp(game) {
  assert.ok(game.fire())
  until(game, () => game.cue, 'Wait for the moving pickup cue')
  assert.ok(game.fire())
  assert.equal(game.phase, 'grasp')
}

function motion(parcel) {
  const { position, rotation, velocity, angularMomentum } = parcel
  return { position: [...position], rotation: [...rotation], velocity: [...velocity], momentum: [...angularMomentum] }
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`)
}

test('the rail accelerates from rest, crosses the handoff line once and brakes clear', () => {
  const feed = railFeed()
  near(feed.z, -0.117)
  near(feed.speed, 0)
  for (const [time, offset, speed] of [
    [0.2, -0.11475, 0.03], [0.4, -0.105, 0.06], [feed.centre, 0, 0.06],
    [2.7, 0.033, 0.06], [2.9, 0.04275, 0.03], [3.1, 0.045, 0], [40, 0.045, 0],
  ]) {
    feed.move(time)
    near(feed.z, offset)
    near(feed.speed, speed)
  }
})

test('the complete moving pickup window follows Reach even after an idle wait', () => {
  const g = createDelivery({moving:true})
  for (let i = 0; i < 109; i++) g.step()
  near(g.feed.time, 0)
  assert.ok(g.fire())
  for (let tick = 1; tick <= 137; tick++) {
    g.step()
    assert.equal(g.cue, tick >= 85 && tick <= 136)
  }
  assert.equal(g.phase, 'miss')
  near(g.grasp, 0)
})

test('the grip inherits the moving parcel pose and velocity and applies a solver impulse', () => {
  const game = createDelivery({ moving: true })
  const { parcel, feed } = game
  const { sim } = game.ape
  startGrasp(game)
  const contact = sim.solve.onContactStep
  let supported
  sim.solve.onContactStep = h => {
    contact(h)
    if (game.phase === 'grasp') supported = motion(parcel)
  }
  until(game, () => game.phase !== 'grasp', 'Finish closing the hand')
  assert.equal(game.phase, 'lift')
  assert.equal(parcel.state, 'held')
  assert.deepEqual(motion(parcel), supported)
  assert.deepEqual(parcel.velocity, [0, 0, feed.speed])
  near(parcel.velocity[2], 0.06)
  assert.equal(parcel.forceN, 0)

  const load = sim.solve.loads[0], step = load.step
  let firstStep = true
  let checked = false
  load.step = (h, free) => {
    if (!firstStep) return step(h, free)
    firstStep = false
    near(h, 1 / 720)
    assert.deepEqual(motion(parcel), supported)
    step(h, free)
    assert.ok(parcel.forceN > 0)
    assert.ok(Math.hypot(...parcel.torque) > 0)
    for (let i = 0; i < 3; i++) {
      const acceleration = -load.force[i] / parcel.mass - (i === 1 ? 9.81 : 0)
      near(parcel.velocity[i], supported.velocity[i] + h * acceleration)
      near(parcel.position[i], supported.position[i] + h * parcel.velocity[i])
      near(parcel.angularMomentum[i], supported.momentum[i] + h * parcel.torque[i])
    }
    checked = true
  }
  game.step()
  assert.ok(checked)
})

test('the pickup times out with the parcel still on the feed when Grip is skipped', () => {
  const game = createDelivery({ moving: true })
  const origin = game.parcel.position[2] - game.feed.z
  assert.ok(game.fire())
  until(game, () => game.cue, 'Wait for the Grip cue')
  assert.ok(game.timeLeft >= 0)
  until(game, () => game.phase === 'miss', 'Wait for the transfer zone to close')
  assert.ok(game.timeLeft < 0)
  assert.equal(game.cue, false)
  assert.equal(game.parcel.state, 'ready')
  near(game.parcel.position[2], origin + game.feed.z)
  near(game.parcel.velocity[2], game.feed.speed)
  assert.equal(game.shot, 0)
  assert.equal(game.fire(), false)
})

test('a secure, aligned grip cannot take the moving parcel with an overspeed hand pad', () => {
  const game = createDelivery({ moving: true })
  startGrasp(game)
  const load = game.ape.sim.solve.loads[0]
  const sample = load.sample
  load.sample = free => {
    sample(free)
    // Change one pad's measured speed without disturbing the closing pose.
    load.pads[1].velocity[2] = game.parcel.velocity[2] + 0.1
  }
  until(game, () => game.phase !== 'grasp', 'Finish the overspeed grasp')
  assert.ok(game.parcel.gap < 0.002)
  assert.equal(game.touch.secure, true)
  assert.ok(game.parcel.relativeSpeed >= 0.1 - 1e-12)
  assert.equal(game.phase, 'miss')
  assert.equal(game.parcel.state, 'ready')
  assert.equal(game.parcel.forceN, 0)
  near(game.parcel.velocity[2], game.feed.speed)
})
