// A controller comparison on the actual Crumb muscles. No rendering or user data.
import { createCrumbleC, similar, crumbleAuthored } from '../src/worlds/crumble-c-body.js'
import { createEffortSense } from '../src/engine/characters/effort.js'
import { observeSteps } from './observe-steps.mjs'

export function trial(hz, feedback) {
  const body = similar(crumbleAuthored, 1.8 / 19)
  const sim = createCrumbleC({ body, settle: 3 }), sensor = createEffortSense()
  const dt = 1 / hz, target = 2.4, ticks = Math.ceil(dt / body.substeps)
  let speed = 0, distance = 0, load = 0, n = 0, low = 0, peak = 0, effort = 0
  observeSteps(sim, () => {
    let force = 0
    for (const l of sim.limbs) if (l.contact) force += l.force[1]
    const ratio = force / (body.trunk.mass * 9.81)
    peak = Math.max(peak, ratio)
    if (ratio < 0.02) low++
    load += ratio
    n++
  })
  const rows = []
  for (let i = 0; i < hz * 32; i++) {
    const second = Math.floor(i / hz)
    const request = second < 12 || second >= 28 ? target : 0
    // The decision sees only the lagged observation from earlier steps.
    const slow = feedback ? Math.min(0.35, Math.max(0, sensor.sensed - 0.1) * 1.5) : 0
    const goal = request * (1 - slow)
    speed += Math.max(-4 * dt, Math.min(4 * dt, goal - speed))
    sim.step(dt, { speed })
    sensor.step(sim.muscles, dt)
    distance += speed * dt
    effort += sensor.exertion
    if ((i + 1) % hz === 0) {
      if (n !== hz * ticks) throw Error('Expected one observation per impulse solve')
      rows.push({ endS: second + 1, request, speed, distance, exertion: effort / hz, strain: sensor.strain,
        sensed: sensor.sensed, meanBW: load / n, peakBW: peak, below2PctMs: low * 1000 / n })
      n = low = peak = load = effort = 0
    }
  }
  return { hz, feedback, rows }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = [60, 72, 90].flatMap(hz => [trial(hz, false), trial(hz, true)])
  console.log(JSON.stringify(results, (key, value) => typeof value === 'number' ? +value.toFixed(5) : value, 2))
}
