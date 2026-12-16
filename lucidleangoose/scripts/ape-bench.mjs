// Crumb's study body. Run from lucidleangoose. All motion on a level treadmill.
// node scripts/ape-bench.mjs > docs/studies/05-figures/ape-gait.json
import assert from 'node:assert/strict'
import { apePace, streetApeBody } from '../src/worlds/crumb-ape-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { measureStance } from './stance-contact.mjs'
import { observeSteps } from './observe-steps.mjs'

// Better at 2 m/s in isolation. Rejected on the held-out speeds.
function plateau(gait, speed) {
  const v = Math.abs(speed)
  const walk = Math.max(0, Math.min(1, (v - 1) / 0.8))
  const run = Math.max(0, Math.min(1, (v - 2.2) / 0.2))
  gait.stride = 0.79 + 0.16 * walk + 0.1 * run
  gait.duty = 0.6 - 0.06 * walk - 0.02 * run
  return gait
}

function observe(sim, warm) {
  const W = sim.body.trunk.mass * 9.81
  const record = { minY: Infinity, maxY: -Infinity, peakBW: 0, lowTicks: 0, samples: 0, sum: 0 }
  observeSteps(sim, () => {
    if (warm-- > 0) return
    let force = 0
    for (const l of sim.limbs) if (l.contact) force += l.force[1]
    const load = force / W
    assert(Number.isFinite(load) && Number.isFinite(sim.trunk.y))
    record.minY = Math.min(record.minY, sim.trunk.y)
    record.maxY = Math.max(record.maxY, sim.trunk.y)
    record.peakBW = Math.max(record.peakBW, load)
    record.sum += load
    record.samples++
    if (load < 0.02) record.lowTicks++
  })
  return expected => {
    const { sum, lowTicks, samples, ...row } = record
    assert.equal(samples, expected)
    return { ...row, below2PctMs: lowTicks / 0.72, meanBW: sum / samples }
  }
}

export function fixed(speed, mode, seconds = 8, stride, duty) {
  const body = streetApeBody()
  if (mode === 'linear') apePace(body.gait, speed)
  if (mode === 'plateau') plateau(body.gait, speed)
  if (mode === 'sweep') Object.assign(body.gait, { stride, duty })
  const sim = createCrumbleC({ body })
  const summary = observe(sim, 3 * 720)
  const { msPerFrame, ...stance } = measureStance(sim, { speed, seconds })
  return { mode, seconds, duty: body.gait.duty, ...stance, ...summary(seconds * 720) }
}

export function transition(hz, top, turn = 0, acceleration = 2, mode = 'linear') {
  const sim = createCrumbleC({ body: streetApeBody() })
  const summary = observe(sim, 0)
  let speed = 0, yaw = 0, distance = 0
  for (let i = 0; i < 12 * hz; i++) {
    const t = i / hz
    const target = t < 8 ? top : 0
    const delta = acceleration / hz
    speed += Math.max(-delta, Math.min(delta, target - speed))
    if (mode === 'linear') apePace(sim.body.gait, speed)
    else plateau(sim.body.gait, speed)
    const rate = t >= 4 && t < 6 ? turn : 0
    sim.step(1 / hz, { speed, turn: rate })
    yaw += rate / hz
    distance += speed / hz
  }
  return { mode, hz, top, turn, acceleration, yaw, distance, endY: sim.trunk.y, ...summary(12 * 720) }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const sweep = [], tracks = [], changes = []
  for (const stride of [0.79, 0.92, 1.05, 1.2, 1.34]) {
    for (const duty of [0.45, 0.52, 0.6]) {
      for (const speed of [1.5, 2.4, 3.1]) sweep.push(fixed(speed, 'sweep', 3, stride, duty))
    }
  }
  for (const stride of [0.9, 0.95, 1, 1.05]) {
    for (const duty of [0.5, 0.52, 0.54, 0.56]) {
      for (const speed of [1.8, 2, 2.2]) sweep.push(fixed(speed, 'sweep', 5, stride, duty))
    }
  }
  for (const mode of ['original', 'linear', 'plateau']) {
    for (const speed of [1, 1.5, 2, 2.4, 3.1]) tracks.push(fixed(speed, mode))
  }
  const holdout = []
  for (const speed of [1.1, 1.4, 1.65, 1.95, 2.15, 2.3, 2.55, 2.85, 3]) {
    for (const mode of ['linear', 'plateau']) holdout.push(fixed(speed, mode))
  }
  for (const hz of [60, 72, 90]) {
    for (const speed of [1.5, 2.4, 3.1]) {
      for (const turn of [0, -0.5, 0.5]) {
        for (const mode of ['linear', 'plateau']) changes.push(transition(hz, speed, turn, 2, mode))
      }
    }
  }
  console.log(JSON.stringify({ sweep, tracks, holdout, changes }, (_, v) => typeof v === 'number' ? +v.toFixed(5) : v, 2))
}
