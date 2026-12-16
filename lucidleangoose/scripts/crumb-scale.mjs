// Compare the live animal to successively smaller bodies at the same gravity.
// node scripts/crumb-scale.mjs > docs/studies/05-figures/scale.json
import { createCrumbleC, crumbleAuthored, crumbleCHeight, similar } from '../src/worlds/crumble-c-body.js'
import { measureStance, measureStand } from './stance-contact.mjs'
import { observeSteps } from './observe-steps.mjs'

const rows = []
for (const height of [crumbleCHeight, 2.7, 2.1, 1.8]) {
  const scale = height / 19
  const body = similar(crumbleAuthored, scale)
  const walk = 3.8 * Math.sqrt(scale)
  const make = () => createCrumbleC({ body, settle: 3 })
  const staticBody = make()
  const stand = measureStand(staticBody)
  const mass = body.trunk.mass
  const reach = body.limbs.find(l => l.fore).segments.reduce((s, q) => s + q.length, 0)
  const tracks = []
  for (const speed of [walk, 1.5 * walk, 3.8 * Math.sqrt(2 / 3)]) {
    const sim = make()
    let ticks = 0, peak = 0, unsupported = 0, total = 0
    observeSteps(sim, () => {
      if (++ticks <= 3 * 720) return
      let force = 0
      for (const l of sim.limbs) if (l.contact) force += l.force[1]
      const load = force / (mass * 9.81)
      if (load < 0.02) unsupported++
      peak = Math.max(peak, load)
      total += load
    })
    const { msPerFrame, ...track } = measureStance(sim, { speed, seconds: 8, warm: 3, dt: 1 / 60 })
    if (ticks !== 11 * 720) throw Error('Unexpected solver step count')
    tracks.push({ ...track, cyclesPerSecond: speed / body.gait.stride, unsupportedMs: unsupported / 0.72,
      meanLoadBW: total / (8 * 720), peakLoadBW: peak })
  }
  rows.push({ backHeightM: height, massKg: mass, shoulderToKnuckleM: reach, stand, tracks })
}
console.log(JSON.stringify(rows, (key, v) => typeof v === 'number' ? +v.toFixed(5) : v, 2))
