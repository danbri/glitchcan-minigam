// node --no-warnings scripts/ape-wait.mjs
// Measure the centre of the rounded knuckle and the velocity of the
// skin at the ground independently. A pad can roll without sliding.
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

function wait(warmStart, iterations, seconds) {
  const g = createDelivery({ carry: true, warmStart })
  g.fire()
  while (g.phase !== 'ready' && g.tick < 300) {
    if (g.cue) g.fire()
    g.step()
  }
  assert.equal(g.phase, 'ready')
  const { sim, loaded } = g.ape, { solve } = sim
  const hand = sim.limb('foreL'), [x,,z] = hand.end
  const contact = solve.onContactStep, initial = solve.iterations
  solve.iterations = iterations
  let peak = 0, slip = 0, speed = 0, steps = 0, sliding = 0
  solve.onPadVelocity = (limb, before, vx, vy, vz) => {
    if (limb === hand && !before) speed = Math.hypot(vx, vz)
  }
  solve.onContactStep = h => {
    contact(h)
    steps++
    assert.ok(loaded(hand) && !g.parcel.limited)
    if (hand.sliding) sliding++
    peak = Math.max(peak, Math.hypot(hand.end[0] - x, hand.end[2] - z))
    slip += speed * h
  }
  for (let i = 0; i < seconds * delivery.hz; i++) {
    g.step()
    assert.equal(g.phase, 'ready')
    assert.ok(g.touch.secure)
  }
  assert.equal(steps, seconds * 720)
  solve.onContactStep = contact
  solve.onPadVelocity = null
  solve.iterations = initial
  for (let i = 0; i < 4 * delivery.hz && !g.cue; i++) g.step()
  assert.ok(g.cue && g.fire())
  for (let i = 0; i < 2 * delivery.hz && !g.arrival; i++) g.step()
  assert.equal(g.score, 1)
  const mm = value => Math.round(value * 1e6) / 1e3
  return { warmStart, iterations, seconds, steps, sliding, peakCentreMm:mm(peak),
    skinTravelMm:mm(slip), flightMs:Math.round(1000 * g.arrival.flight) }
}

const cold = wait(false, 3, 60), reference = wait(false, 12, 5), warm = wait(true, 3, 60)
console.table([cold, reference, warm])
assert.ok(cold.peakCentreMm > 75 && warm.peakCentreMm < 1)
assert.ok(reference.peakCentreMm < 0.1 && warm.skinTravelMm < 0.1)
assert.equal(warm.sliding, 0)
