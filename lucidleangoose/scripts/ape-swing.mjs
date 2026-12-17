// Crumb's moving wrist. Run from lucidleangoose.
// node scripts/ape-swing.mjs > docs/studies/05-figures/ape-swing.json
import { pathToFileURL } from 'node:url'
import { driveBody, speeds, rates, pose } from './ape-drive.mjs'
import { stopTrial } from './ape-stop.mjs'
import { apePace } from '../src/worlds/crumb-ape-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'

export const choices = {
  refit: { label: 'Free target' },
  low: { label: 'Lower swing', lift: .15 },
  clip: { label: 'Limit wrist', redistribute: 0 },
  share: { label: 'Share correction', redistribute: 1 },
  margin: { label: 'Leave room', redistribute: 0, margin: .18 },
  early: { label: 'Advance swing', lead: .06 },
  timed: { label: 'Room and timing', redistribute: 0, margin: .18, lead: .06 },
  rest: { label: 'Plant at rest', redistribute: 0, margin: .18, lead: .06, plantOnStop: true },
  taper: { label: 'Reduce lift', redistribute: 0, margin: .18, lead: .06, slowLift: .5 },
  ease: { label: 'Ease down', redistribute: 0, margin: .18, lead: .06, slowLift: .5, plantOnStop: true }
}
export function bodyFor(id) {
  if (!Object.hasOwn(choices, id)) throw new Error('Unknown swing')
  const body = driveBody('refit')
  if (choices[id].plantOnStop) body.gait.plantOnStop = true
  if (choices[id].slowLift) body.gait.slowLift = choices[id].slowLift
  const { redistribute, margin = 0 } = choices[id]
  if (redistribute != null) {
    for (const limb of body.limbs) if (limb.fore) limb.swingLimit = { joint: 2, redistribute, margin }
  }
  return body
}
export function brake(id, hz, side, phase, top) {
  const base = bodyFor(id)
  if (choices[id].lift != null) throw new Error('No low swing in the braking comparison')
  const r = stopTrial({ base, method: 'short', lead: choices[id].lead, hz, side, phase, top })
  const { ok, ready, delay, transfer, walk, trial } = r
  return { id, hz, side, phase, top, ok, ready, delay, walkPeak: walk.peakBW, walkLow: walk.low,
    transferLow: transfer.low, held: trial.held, limited: trial.limited, peakPad: trial.peakPad,
    bad: [trial.phases.reach.bad, trial.bad, trial.phases.release.bad], pass: trial.pass }
}
export const finalists = ['refit', 'timed', 'rest', 'taper', 'ease']
export function stops() {
  const rows = []
  for (const id of finalists) for (const top of [1.5, 1.9]) {
    for (const hz of rates) for (const side of [-1, 1]) for (const offset of [0, .25, .5, .75]) {
      rows.push(brake(id, hz, side, offset + (top === 1.5 ? 0 : .125), top))
    }
    console.error('Braked', id, top, rows.length)
  }
  return rows
}

const weight = 355 * 9.81
const deg = 180 / Math.PI
const bound = (q, j) => Math.max(0, j.lo - q, q - j.hi)
function summary() {
  return { samples: 0, beyond: [0,0,0], excess: [0,0,0], stops: 0, asked: 0, clipped: 0, contactBeyond: 0,
    minY: Infinity, maxY: -Infinity, peakBW: 0, meanBW: 0, low: 0, clearance: 0, contacts: 0, sliding: 0,
    slip: 0, slide: 0, landings: 0, down: 0, across: 0, maxDown: 0, arrivals: [0,0] }
}

function measure(sim, observe) {
  const hands = sim.limbs.filter(l => l.fore).map(l => ({
    l, motor: sim.muscles.find(m => m.j === l.joints[2] && m.route),
    air: 0, ready: false, down: 0, across: 0, slip: 0,
  }))
  const byLimb = new Map(hands.map(hand => [hand.l, hand]))
  const parts = {}
  let s
  sim.solve.onPadVelocity = (l, before, x, y, z) => {
    const hand = byLimb.get(l)
    if (!hand) return
    if (before) {
      hand.down = Math.max(0, -y)
      hand.across = Math.hypot(x, z)
    } else hand.slip = Math.hypot(x, z)
  }
  sim.solve.onContactStep = h => {
    let load = 0
    for (const l of sim.limbs) load += l.force[1] / weight
    s.samples++
    s.minY = Math.min(s.minY, sim.trunk.y)
    s.maxY = Math.max(s.maxY, sim.trunk.y)
    s.meanBW += load
    s.peakBW = Math.max(s.peakBW, load)
    if (load < .02) s.low++
    for (const hand of hands) {
      const { l, motor } = hand
      const wrist = l.joints[2]
      for (let i = 0; i < 3; i++) {
        const j = l.joints[i], diff = bound(j.angle, j)
        if (!diff) continue
        s.beyond[i]++
        s.excess[i] = Math.max(s.excess[i], diff * deg)
        if (i === 2 && l.contact) s.contactBeyond++
      }
      const aim = motor.route.target
      if (bound(aim, wrist)) s.asked++
      const raw = l.swingLimit?.request
      if (Number.isFinite(raw) && raw !== wrist.stance) s.clipped++
      if (aim < motor.route.path.minAngle || aim > motor.route.path.maxAngle) s.stops++
      s.clearance = Math.max(s.clearance, l.end[1] - l.radius)
      // Count only a landing after a continuous gap of at least 10 ms.
      // Do not label the support already present at the start as a landing.
      if (!l.contact) {
        if (++hand.air >= 8) hand.ready = true
      } else {
        hand.air = 0
        if (l.force[1] > .01 * weight) {
          s.contacts++
          s.slip += hand.slip * h
          if (l.sliding) {
            s.sliding++
            s.slide += hand.slip * h
          }
          if (hand.ready) {
            hand.ready = false
            s.landings++
            s.arrivals[l.side > 0 ? 0 : 1]++
            s.down += hand.down
            s.across += hand.across
            s.maxDown = Math.max(s.maxDown, hand.down)
          }
        }
      }
    }
    observe?.(s.samples - 1, load)
  }
  return {
    start(part) { s = parts[part] ??= summary() },
    finish() {
      for (const row of Object.values(parts)) {
        row.meanBW /= row.samples
        if (row.landings) {
          row.down /= row.landings
          row.across /= row.landings
        } else row.down = row.across = row.maxDown = null
      }
      return parts
    }
  }
}

function create(id) {
  const body = bodyFor(id)
  const sim = createCrumbleC({ body })
  const { lead, lift } = choices[id]
  if (lead != null) sim.solve.lead = lead
  if (lift != null) sim.solve.lift = lift
  return sim
}

export function straight(id, speed, hz) {
  const sim = create(id)
  if (speed) apePace(sim.body.gait, speed)
  for (let i = 0; i < 2*hz; i++) sim.step(1/hz, { speed })
  const measurement = measure(sim)
  measurement.start('sample')
  for (let i = 0; i < 3*hz; i++) sim.step(1/hz, { speed })
  const { sample } = measurement.finish()
  if (sample.samples !== 2160) throw Error('Bad sample clock')
  return { id, speed, hz, ...sample }
}

export function transition(id, speed, hz, turn) {
  const sim = create(id)
  const hand = sim.limb('foreR')
  const trace = speed === 3.1 && !turn && hz === 72 ? { poses: [], force: [], height: [], belt: [] } : undefined
  const after = { samples: 0, peakBW: 0, clearance: 0, lastFree: null, stable: null }
  let v = 0, braking = false, consecutive = 0
  const measurement = measure(sim, (tick, load) => {
    if (!braking) return
    // Every 12th solve is one synchronous film sample, including force.
    if (trace && tick % 12 === 0) {
      trace.poses.push(pose({sim}))
      trace.force.push(hand.force[1])
      trace.height.push(hand.end[1] - hand.radius)
      trace.belt.push(v)
    }
    if (v > 0) return
    after.samples++
    after.peakBW = Math.max(after.peakBW, load)
    let planted = true
    for (const l of sim.limbs) {
      if (l.fore) after.clearance = Math.max(after.clearance, l.end[1] - l.radius)
      if (!l.contact || l.force[1] <= .01 * weight) planted = false
    }
    if (!planted) after.lastFree = after.samples
    consecutive = planted ? consecutive + 1 : 0
    if (after.stable == null && consecutive >= 72) after.stable = after.samples
  })
  for (let i = 0; i < 12*hz; i++) {
    const t = i/hz
    braking = t >= 8
    v = t < 8 ? Math.min(speed, v + 2/hz) : Math.max(0, v - 2/hz)
    apePace(sim.body.gait, v)
    measurement.start(t < 4 ? 'start' : t < 6 ? 'turn' : t < 8 ? 'exit' : 'brake')
    sim.step(1/hz, { speed: v, turn: t >= 4 && t < 6 ? turn : 0 })
  }
  const parts = measurement.finish()
  if (Object.values(parts).reduce((n,s) => n + s.samples, 0) !== 8640) throw Error('Bad transition clock')
  return { id, speed, hz, turn, parts, after, trace }
}

export function runs() {
  const walks = [], changes = []
  // Steady speeds are zero or at least 0.8 m/s. Only the first seven
  // variants differ there. Exercise the last three during transitions.
  for (const id of Object.keys(choices).filter(k => !choices[k].plantOnStop && !choices[k].slowLift)) {
    for (const hz of rates) for (const speed of speeds) walks.push(straight(id, speed, hz))
    console.error('Walked', id, walks.length)
  }
  for (const id of finalists) for (const speed of [1.5, 2.4, 3.1]) {
    for (const hz of rates) for (const turn of [0, -.5, .5]) changes.push(transition(id, speed, hz, turn))
    console.error('Turned', id, speed, changes.length)
  }
  return { choices, walks, changes }
}

export function serialise(data) {
  return JSON.stringify(data, (k, v) => {
    if (typeof v !== 'number') return v
    if (!Number.isFinite(v)) throw Error('Non-finite value in ' + k)
    return +v.toFixed(6)
  })
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  console.log(serialise({ ...runs(), stops: stops() }))
