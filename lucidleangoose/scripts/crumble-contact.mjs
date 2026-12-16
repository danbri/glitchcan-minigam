// node scripts/crumble-contact.mjs [path to a Lucid Goose checkout] [--fine] [--pace=0.5 | --gaits]
// Both hands, the near and far fields, and the impulse delivered during a plant.
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Vector3, Quaternion } from 'three'
import { regionDistance } from '../src/engine/field-sample.js'

export const grid = process.argv.includes('--fine')
  ? [[0.06, 20], [0.015, 4], [0.00375, 4]]
  : [[0.12, 10], [0.03, 4], [0.0075, 4]]

// Find the strongest contact on a patch of flat ground, then the zero crossing
// on that vertical. A signed distance estimate alone is not a vertical gap.
export function surface(group, limb) {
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

// The solver increments the counter after each impulse solve. Splitting step()
// into smaller calls would also change the control and soft tissue clocks.
export function observeSteps(sim, observe) {
  let steps = sim.stats.steps
  Object.defineProperty(sim.stats, 'steps', {
    get() { return steps },
    set(value) {
      steps = value
      observe()
    },
  })
}

function range(values) {
  return {
    minMm: Math.round(1000 * Math.min(...values)),
    maxMm: Math.round(1000 * Math.max(...values)),
    meanAbsMm: +(1000 * values.reduce((sum, x) => sum + Math.abs(x), 0) / values.length).toFixed(2),
  }
}

export async function audit(root = new URL('../', import.meta.url), pace = 1) {
  const load = path => import(new URL(path, root), { with: { type: 'json' } }).then(m => m.default)
  const doc = await load('public/wildlife/crumble.json')
  const far = await load('public/wildlife/crumble-far.json')
  const { compileField } = await import(new URL('src/engine/field-program.js', root))
  const { createCrumbleC, crumbleChannels, crumbleWalk } = await import(new URL('src/worlds/crumble-c-body.js', root))
  const speed = pace * crumbleWalk
  const sim = createCrumbleC({ settle: 2, body: doc.physics.anatomy, soft: doc.physics.soft })
  const fields = [compileField(doc), compileField(far)]
  const hz = 60, ticks = Math.ceil((1 / hz) / sim.body.substeps), dt = 1 / (hz * ticks)
  const hands = ['L', 'R'].map(side => {
    const groups = fields.map(f => f.groups.find(g => g.shapes.some(s => s.id === 'hand' + side)))
    return { side, limb: sim.limb('fore' + side), groups, knuckle: groups[0].shapes.find(s => s.id === 'kn2' + side),
      near: [], far: [], skinSteps: [], point: new Vector3(), previous: -1 }
  })
  const plants = [], channels = {}
  let frame, tick
  observeSteps(sim, () => {
    tick++
    for (const h of hands) {
      const l = h.limb
      if (!l.contact) {
        const p = h.plant
        if (p && p.start[0] >= 180) {
          p.release = [frame, tick]
          for (const key of ['peakN', 'first20msNs', 'totalNs']) p[key] = Math.round(p[key])
          plants.push(p)
        }
        h.plant = null
        h.loaded = false
        continue
      }
      const p = h.plant ??= { side: h.side, start: [frame, tick], steps: 0, sliding: 0, loadIntervals: 0,
        peakN: 0, first20msNs: 0, totalNs: 0 }
      const force = l.force[1]
      if (force > 0 && !h.loaded) p.loadIntervals++
      h.loaded = force > 0
      p.peakN = Math.max(p.peakN, force)
      p.first20msNs += Math.max(0, Math.min(dt, 0.020 - p.steps * dt)) * force
      p.totalNs += dt * force
      if (l.sliding) p.sliding++
      p.steps++
    }
  })
  const point = new Vector3(), inverse = new Quaternion()
  for (frame = 1; frame <= 500; frame++) {
    tick = 0
    sim.step(1 / hz, { speed })
    if (tick !== ticks) throw Error('Substep observation lost')
    if (frame < 180) continue
    crumbleChannels(sim, channels, doc.physics.channels.shapes)
    for (const f of fields) f.update(channels)
    for (const h of hands) {
      if (!(h.limb.force[1] > 0)) continue
      const { x, z, gap } = surface(h.groups[0], h.limb)
      h.near.push(gap)
      h.far.push(surface(h.groups[1], h.limb).gap)
      // Transport the previous point with the middle knuckle for one interval.
      // Comparing consecutive minima would count roll as sliding.
      const { center, quat } = h.knuckle
      if (h.previous === frame - 1) {
        point.copy(h.point).applyQuaternion(quat).add(center)
        h.skinSteps.push(Math.hypot(point.x - h.x, point.z - h.z + speed / hz))
      }
      h.point.set(x, h.limb.support + gap, z).sub(center).applyQuaternion(inverse.copy(quat).invert())
      h.previous = frame
      h.x = x
      h.z = z
    }
  }
  return {
    hz, ticksPerFrame: ticks, settleSeconds: 2, speedMps: speed, frameRange: [180, 500],
    hands: hands.map(h => {
      const steps = h.skinSteps.sort((a, b) => a - b)
      if (!steps.length) throw Error('No consecutive loaded samples on ' + h.side)
      return { side: h.side, loaded: h.near.length, near: range(h.near), far: range(h.far),
        knuckleTravelMmPerFrame: { count: steps.length, median: +(1000 * steps[steps.length >> 1]).toFixed(2),
          p95: +(1000 * steps[Math.floor(0.95 * steps.length)]).toFixed(2) } }
    }),
    plants,
  }
}

// Stress the actual asset at three control rates. The stance probe reports the
// centre's travel as a fraction of stride, which includes rolling on the pad.
async function gaits(root = new URL('../', import.meta.url)) {
  const { default: doc } = await import(new URL('public/wildlife/crumble.json', root), { with: { type: 'json' } })
  const { createCrumbleC, crumbleWalk } = await import(new URL('src/worlds/crumble-c-body.js', root))
  const { measureStance } = await import('./stance-contact.mjs')
  const rows = [], seconds = 26, settle = 2
  for (const hz of [60, 72, 90]) for (const pace of [0.5, 1, 1.5]) {
    const sim = createCrumbleC({ settle, body: doc.physics.anatomy, soft: doc.physics.soft })
    const { slip, slipMax, stances, touchdowns } = measureStance(sim, { speed: pace * crumbleWalk, seconds, dt: 1 / hz })
    rows.push({ hz, pace, stances, touchdowns, slip, slipMax })
  }
  return { seconds, settle, walkMps: crumbleWalk, rows }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.argv.slice(2).find(a => !a.startsWith('--'))
  const source = root ? pathToFileURL(resolve(root) + '/') : undefined
  const arg = process.argv.find(a => a.startsWith('--pace='))
  const pace = arg ? Number(arg.slice(7)) : 1
  if (![0.5, 1, 1.5].includes(pace)) throw Error('Use --pace=0.5, --pace=1 or --pace=1.5')
  const all = process.argv.includes('--gaits')
  if (all && arg) throw Error('--gaits already measures all three paces')
  console.log(JSON.stringify(all ? await gaits(source) : await audit(source, pace), null, 2))
}
