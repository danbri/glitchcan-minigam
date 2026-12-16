// Find frames where a loaded hand and its near field disagree on the paving.
// Run with node scripts/crumble-plant.mjs [--json | --studio | --substeps] [--fine]. Metres, newtons and 60 Hz.
// The CPU smooth union includes the knuckles but excludes shader hair relief.
import { Vector3 } from 'three'
import doc from '../public/wildlife/crumble.json' with { type: 'json' }
import { compileField } from '../src/engine/field-program.js'
import { regionDistance } from '../src/engine/field-sample.js'
import shot from '../docs/studies/03-hand/shot.json' with { type: 'json' }
import { createCrumbleC, crumbleChannels, crumbleWalk, crumbleCHeight } from '../src/worlds/crumble-c-body.js'

const grid = process.argv.includes('--fine')
  ? [[0.06, 20], [0.015, 4], [0.00375, 4]]
  : [[0.12, 10], [0.03, 4], [0.0075, 4]]

// Find the strongest contact on a patch of flat ground, then the zero crossing
// on that vertical. A signed distance estimate alone is not a vertical gap.
function surface(group, limb) {
  const p = new Vector3()
  let x = limb.end[0], z = limb.end[2], best = Infinity
  const height = limb.support
  for (const [spacing, half] of grid) {
    const a = x, b = z
    for (let i = -half; i <= half; i++) for (let j = -half; j <= half; j++) {
      const d = regionDistance(group, p.set(a + i * spacing, height, b + j * spacing))
      if (d < best) {
        best = d
        x = p.x
        z = p.z
      }
    }
  }
  const at = y => regionDistance(group, p.set(x, height + y, z))
  let lo = -1, hi = 1
  if (!(at(lo) > 0 && at(hi) < 0)) throw Error('Expected a hand surface inside the vertical search interval')
  for (let i = 0; i < 16; i++) {
    const y = (lo + hi) / 2
    if (at(y) > 0) lo = y
    else hi = y
  }
  return { x, z, gap: (lo + hi) / 2 }
}

const sim = createCrumbleC({ settle: 2, body: doc.physics.anatomy, soft: doc.physics.soft })
const field = compileField(doc)
const group = field.groups.find(g => g.shapes.some(s => s.id === 'kn1L'))
const hand = sim.limb('foreL')
if (!group || !hand) throw Error('Expected a left knuckle group and foreL limb')
const channels = {}
const samples = []
const studio = process.argv.includes('--studio')
const shots = []
const trace = process.argv.includes('--substeps')
const transitions = []
let frame, tick
if (trace) {
  // anatomy.js increments this public counter just after each solve. Observe
  // it here so supportShare and soft tissue still update once per full frame.
  let steps = sim.stats.steps
  Object.defineProperty(sim.stats, 'steps', {
    get() { return steps },
    set(value) {
      steps = value
      tick++
      if (frame < 180) return
      const last = transitions.at(-1)
      const held = !!hand.contact, loaded = hand.force[1] > 0
      if (last && held === last.held && loaded === last.loaded && hand.touchdowns === last.touchdowns) return
      transitions.push({ frame, tick, held, loaded, touchdowns: hand.touchdowns,
        forceN: Math.round(hand.force[1]), spherePenetrationMm: Math.round(1000 * hand.pen) })
    },
  })
}
for (frame = 1; frame <= 330; frame++) {
  tick = 0
  sim.step(1 / 60, { speed: crumbleWalk })
  if (trace && tick !== Math.ceil((1 / 60) / doc.physics.anatomy.substeps)) throw Error('Missing substep observation')
  // Hold the camera and the slab fixed in world space. Translate the root
  // by the treadmill distance, including on a future run with no force.
  if (studio) {
    if (shot.frames.includes(frame)) {
      const pose = crumbleChannels(sim, {}, doc.physics.channels.shapes)
      for (const [name, camera] of Object.entries(shot.cameras)) shots.push({
        ...camera, name: name + '-' + frame, doc: 'public/wildlife/crumble.json',
        position: [0, 0, frame * crumbleWalk / 60], height: crumbleCHeight, channels: structuredClone(pose),
        night: shot.night, sunYaw: shot.sunYaw, time: frame / 60,
      })
    }
    continue
  }
  if (frame < 180 || !(hand.force[1] > 0)) continue
  field.update(crumbleChannels(sim, channels, doc.physics.channels.shapes))
  const { x, z, gap } = surface(group, hand)
  samples.push({
    frame, loadN: Math.round(hand.force[1]),
    supportMm: Math.round(1000 * (hand.end[1] - hand.radius - hand.support)),
    surfaceMm: Math.round(1000 * gap),
    xMm: Math.round(1000 * x), zMm: Math.round(1000 * (z + crumbleWalk * frame / 60)),
  })
}
if (studio) {
  if (shots.length !== shot.frames.length * Object.keys(shot.cameras).length) throw Error('Missing study frame')
  console.log(JSON.stringify({ study: shot.study, sizePx: shot.sizePx, shots }))
} else if (trace) {
  console.log(JSON.stringify({ hz: 60, ticksPerFrame: tick, transitions, samples }, null, 2))
} else if (!samples.length) throw Error('No loaded foreL samples')
else if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ hz: 60, speedMps: crumbleWalk, settleSeconds: 2, grid, samples }, null, 2))
} else {
  console.log(samples.length, 'loaded frames. Positive heights are above the paving.')
  console.table(samples.filter((sample, i) => !i || i === samples.length - 1 || sample.frame % 6 === 0))
}
