// node scripts/ape-hold.mjs > docs/studies/05-figures/ape-hold.json
import { createApeHold } from '../src/worlds/crumb-ape-hold.js'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'
import { apeMass } from '../src/worlds/crumb-ape-body.js'

export function holdTrial(options, observe, stance) {
  const { hz, mass, side, point } = options
  const a = createApeHold(options, stance)
  const { sim, parcel, wb, load } = a
  const W = a.weight, total = W + mass * 9.81, other = sim.limb(side > 0 ? 'foreR' : 'foreL')
  const drag = sim.solve.trunkDamping * sim.body.trunk.damping * apeMass
  const lastHalf = 2.5
  let steps = 0, limited = 0, bad = 0, peak = 0, peakPad = 0, latePad = 0, peakGap = 0, minMargin = Infinity
  let lateN = 0, opposite = 0, forceError = 0, lateForce = 0, pitch = 0, roll = 0, shoulder = 0, wrist = 0, effort = 0
  let handImpulse = 0, external = 0, lateImpulse = 0, held = true
  let minY = Infinity, lastFy = 0, chatter = 0, drift = 0
  if (observe) sim.solve.onContactStep = h => observe(a, 'reach', h)
  for (let i = 0; i < 3 * hz; i++) a.tick()
  const initial = [sim.trunk.x, sim.trunk.z]
  const initialPad = a.error()
  const initialOther = other.force[1]
  const startVy = sim.trunk.vy
  // Vertical momentum in the engine's translational model. The controller
  // uses a distributed centre of mass for balance but M*vy for translation.
  let prev = startVy
  sim.solve.onContactStep = h => {
    observe?.(a, 'loaded', h)
    steps++
    const late = steps > 720 * lastHalf
    const heldNow = !parcel || parcel.state === 'held'
    if (!heldNow) held = false
    if (parcel?.limited) limited++
    if (heldNow && parcel) peakGap = Math.max(peakGap, parcel.gap)
    peak = Math.max(peak, parcel?.forceN ?? 0)
    minY = Math.min(minY, sim.trunk.y)
    drift = Math.max(drift, Math.hypot(sim.trunk.x - initial[0], sim.trunk.z - initial[1]))
    const gap = Math.hypot(...load.position.map((x, k) => x - point[k]))
    peakPad = Math.max(peakPad, gap)
    const loaded = sim.limbs.filter(a.loaded)
    const c = wb.centreOfMass()
    const ratio = parcel && heldNow ? mass / (apeMass + mass) : 0
    if (ratio) for (let k = 0; k < 3; k++) c[k] += ratio * (parcel.position[k] - c[k])
    const margin = supportMargin(hull(loaded.map(l => [l.end[0], l.end[2]])), [c[0], c[2]])
    if (Number.isFinite(margin)) minMargin = Math.min(minMargin, margin)
    if (loaded.length !== 3 || a.loaded(sim.limb(a.name)) || !(margin > 0)) bad++
    let fy = 0
    for (const l of sim.limbs) fy += l.force[1]
    const floor = parcel?.floorImpulse ?? 0
    const parked = parcel?.state === 'landed' && !floor
    external += (fy - total - drag * prev + (parked ? mass * 9.81 : 0)) * h + floor
    handImpulse += -load.force[1] * h
    prev = sim.trunk.vy
    if (late) {
      lateN++
      latePad = Math.max(latePad, gap)
      lateImpulse += fy * h
      opposite += other.force[1]
      lateForce += -load.force[1]
      forceError = Math.max(forceError, Math.abs(-load.force[1] - mass * 9.81))
      chatter = Math.max(chatter, Math.abs(load.force[1] - lastFy))
      pitch += load.pitchTorque
      roll += load.rollTorque
      shoulder += load.torque[0]
      wrist += load.torque[2]
      for (const m of sim.muscles) if (m.j.limb?.name === a.name) effort = Math.max(effort, m.a)
    }
    lastFy = load.force[1]
  }
  for (let i = 0; i < 3 * hz; i++) a.tick()
  const momentumError = apeMass * (sim.trunk.vy - startVy) + mass * (parcel?.velocity[1] ?? 0) - external
  const released = parcel?.velocity.slice()
  const releaseTime = sim.time
  let releaseError = null, landingTime = null
  sim.solve.onContactStep = h => {
    observe?.(a, 'release', h)
    if (parcel?.state === 'released' && releaseError === null) {
      releaseError = Math.hypot(...parcel.velocity.map((v, i) => v - released[i] + (i === 1 ? 9.81 * h : 0)))
    }
    if (parcel?.state === 'landed' && landingTime === null && held) landingTime = sim.time - releaseTime
  }
  for (let i = 0; i < hz; i++) a.tick()
  return { ...options, steps, held, bad, limited, minMargin, minY, initialPad, peakPad, latePad, peakGap, drift,
    peak, chatter, lateForce: lateForce / lateN, forceError, handImpulse, momentumError, lateGroundN: lateImpulse * 2,
    initialOther, lateOtherN: opposite / lateN, pitch: pitch / lateN, roll: roll / lateN,
    shoulder: shoulder / lateN, wrist: wrist / lateN, effort, releaseError, landingTime, recovery: a.error() }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const rows = []
  function add(series, hz, side, z, ratio, params) {
    const row = holdTrial({ hz, side, point: [side * 0.36, 0.6, z], mass: apeMass * ratio, ...params })
    rows.push({ series, ...row })
  }
  for (const z of [0.74, 0.91]) {
    for (const method of ['fixed', 'reduced', 'bounded']) add('grip', 72, 1, z, 0.1, { method, gain: 0, damping: 1 })
    for (const period of [0.44, 0.25, 0.15, 0.1, 0.07, 0.045]) {
      for (const gain of [0.7, 1]) add('pace', 72, 1, z, 0.1, { period, damping: 1, gain })
    }
    for (const damping of [3, 5, 8, 11, 14, 18]) {
      for (const gain of [0.75, 1]) add('damping', 72, 1, z, 0.1, { gain, damping })
    }
  }
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) for (const z of [0.74, 0.91]) {
    for (const ratio of [0, 0.01, 0.05, 0.1]) add('hold', hz, side, z, ratio)
    add('unexpected', hz, side, z, 0.1, { gain: 0 })
  }
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) {
    for (const [x, y, z] of [[0.32, 0.48, 0.82], [0.41, 0.68, 0.95], [0.27, 0.8, 0.88]]) {
      const row = holdTrial({ hz, side, point: [side * x, y, z], mass: apeMass * 0.1 })
      rows.push({ series: 'other', ...row })
    }
  }
  console.log(JSON.stringify(rows, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v, 2))
}
