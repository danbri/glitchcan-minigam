// node scripts/ape-delivery.mjs > docs/studies/05-figures/ape-delivery.json
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const contactHz = 720
const strategies = {
  onCue: game => game.cue,
  offCue: game => !game.cue && Math.abs(game.bot[2] - delivery.middle) < 0.045,
  fast: () => true
}

function play(shouldFire) {
  const game = createDelivery()
  const { sim, loaded, weight } = game.ape
  const original = sim.solve.onContactStep
  const shots = []
  let shot
  sim.solve.onContactStep = h => {
    original(h)
    if (!shot) return

    const { parcel } = game
    const { grip, support } = shot
    if (parcel.state === 'held') {
      grip.peakN = Math.max(grip.peakN, parcel.forceN)
      grip.peakGapM = Math.max(grip.peakGapM, parcel.gap)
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
    }
    game.step()
    if (shot && game.arrival) {
      assert.equal(shot.support.ticks, Math.round((game.elapsed - shot.fireS) * contactHz))
      const { time, position, velocity } = game.launch
      const { hit, flight, x = null, z = null } = game.arrival
      shot.launch = { timeS: time, position, velocity }
      shot.landing = { hit, flightS: flight, x, z }
      shots.push(shot)
      shot = null
    }
  }
  assert.equal(game.phase, 'done')
  assert.equal(shots.length, delivery.rounds)
  return { score: game.score, elapsedS: game.elapsed, shots }
}

const matches = Object.fromEntries(Object.entries(strategies).map(([name, shouldFire]) => [name, play(shouldFire)]))
const round = (_, value) => typeof value === 'number' ? Number(value.toFixed(4)) : value
console.log(JSON.stringify({ contactHz, matches }, round, 2))
