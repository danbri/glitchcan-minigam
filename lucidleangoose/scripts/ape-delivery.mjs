// Use --point to reproduce the original single-point benchmark.
// Use --old-aim to try the original arm target with the spinning grip.
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const contactHz = 720
const strategies = {
  onCue: game => game.cue,
  offCue: game => !game.cue && Math.abs(game.bot[2] - delivery.middle) < 0.045,
  fast: () => true
}

function play(shouldFire, options) {
  const game = createDelivery(options)
  const { sim, loaded, weight } = game.ape
  const original = sim.solve.onContactStep
  const shots = []
  let shot, impact
  sim.solve.onContactStep = h => {
    original(h)
    if (!shot) return

    const { parcel } = game
    const { grip, support } = shot
    if (parcel.state === 'held') {
      grip.peakN = Math.max(grip.peakN, parcel.forceN)
      grip.peakGapM = Math.max(grip.peakGapM, parcel.gap)
      if (options.spin) {
        grip.peakTorqueNm = Math.max(grip.peakTorqueNm, Math.hypot(...parcel.torque))
        if (parcel.limited) grip.limitedTicks++
      }
    }
    if (options.spin && !impact && parcel.state === 'landed') {
      // A miss crosses the deck plane first but lands on the floor later.
      impact = { rotation: parcel.rotation.slice(), supportDepthM: parcel.radius }
    }
    let pads = 0, totalN = 0
    for (const limb of sim.limbs) {
      if (loaded(limb)) pads++
      totalN += Math.max(0, limb.force[1])
    }
    support.ticks++
    support.minPads = Math.min(support.minPads, pads)
    support.minBW = Math.min(support.minBW, totalN / weight)
    if (pads < 3) support.belowThreeTicks++
  }

  for (let frame = 0; frame < 40 * delivery.hz && game.phase !== 'done'; frame++) {
    if (game.phase === 'ready' && shouldFire(game)) {
      assert.ok(game.fire())
      shot = {
        round: game.shot, fireS: game.elapsed, fireBotZ: game.bot[2],
        grip: { peakN: 0, peakGapM: 0 },
        support: { ticks: 0, minPads: Infinity, minBW: Infinity, belowThreeTicks: 0 }
      }
      if (options.spin) Object.assign(shot.grip, { peakTorqueNm: 0, limitedTicks: 0 })
      impact = null
    }
    game.step()
    if (shot && game.arrival) {
      assert.equal(shot.support.ticks, Math.round((game.elapsed - shot.fireS) * contactHz))
      const { time, position, velocity } = game.launch
      const { hit, flight, x = null, z = null } = game.arrival
      shot.launch = { timeS: time, position, velocity }
      shot.landing = { hit, flightS: flight, x, z }
      if (options.spin) {
        const { rotation, momentum, rate } = game.launch
        assert.ok(impact)
        Object.assign(shot.launch, {
          rotation, angularMomentum: momentum, spinRadS: rate, spinSpeedRadS: Math.hypot(...rate)
        })
        Object.assign(shot.landing, impact)
      }
      shots.push(shot)
      shot = null
    }
  }
  assert.equal(game.phase, 'done')
  assert.equal(shots.length, delivery.rounds)
  return { score: game.score, elapsedS: game.elapsed, shots }
}

const [mode, ...extra] = process.argv.slice(2)
assert.ok(!extra.length && [undefined, '--point', '--old-aim'].includes(mode), 'Use --point or --old-aim')
const options = { spin: mode !== '--point' }
if (mode === '--old-aim') options.aimHigh = [-0.43, 1.1, 1.24]
const matches = Object.fromEntries(Object.entries(strategies).map(([name, shouldFire]) => [name, play(shouldFire, options)]))
const round = (_, value) => typeof value === 'number' ? Number(value.toFixed(4)) : value
console.log(JSON.stringify({ contactHz, matches }, round, 2))
