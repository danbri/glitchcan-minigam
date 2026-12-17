// From a travelling belt to a free reach. One rig, no resets.
// node scripts/ape-stop.mjs > docs/studies/05-figures/ape-stop.json
import { pathToFileURL } from 'node:url'
import { HOLD_PRESS, minJerk } from '../src/engine/characters/whole-body.js'
import { createApeStance } from '../src/worlds/crumb-ape-reach.js'
import { highPosture } from '../src/worlds/crumb-ape-hold.js'
import { apePace } from '../src/worlds/crumb-ape-body.js'
import { trialBody } from './ape-fit.mjs'
import { postureTrial } from './ape-posture.mjs'

export function stopTrial({ method, hz, side, phase, top = 1.5, base = trialBody('roots'), lead, aim, observe, beforeReach,
  ramp = 0, quiet = 0, exact = false, onTransfer, shift }) {
  if (!['height', 'fixed', 'gate', 'press', 'short'].includes(method)) throw new Error('Unknown stop trial')
  if (![ramp, quiet].every(t => Number.isFinite(t) && t >= 0)) throw RangeError('Invalid transfer interval')
  const stance = createApeStance({ base, mode: 'stance' })
  const { sim, wb } = stance
  if (lead != null) sim.solve.lead = lead
  sim.settle(3)
  const stride = apePace(sim.body.gait, top).stride
  const extra = Math.round(phase * hz * stride / top)
  const brake = 8 * hz + extra, duration = Math.ceil(top * hz / 2)
  let speed = 0, actualPhase
  const walk = { peakBW: 0, low: 0, steps: 0 }
  const transfer = { peakBW: 0, low: 0, steps: 0 }
  let stage = walk, stable = 0
  sim.solve.onContactStep = () => {
    let total = 0, count = 0
    for (const l of sim.limbs) {
      total += l.force[1]
      if (l.contact && l.force[1] > 0.01 * wb.weight) count++
    }
    const bw = total / wb.weight
    if (stage === transfer) onTransfer?.(stance, stage.steps, bw)
    stage.steps++
    if (bw < 0.02) stage.low++
    stage.peakBW = Math.max(bw, stage.peakBW)
    stable = count === 4 ? stable + 1 : 0
  }
  for (let i = 0; i < brake + duration; i++) {
    if (i === brake) actualPhase = sim.limb('foreL').phase
    speed = i < brake ? Math.min(top, speed + 2 / hz) : Math.max(0, speed - 2 / hz)
    if (exact && i === brake + duration - 1) speed = 0
    apePace(sim.body.gait, speed)
    sim.step(1 / hz, { speed })
  }
  const atStop = sim.limbs.map(l => l.force[1])
  stage = transfer
  stable = 0
  // The ground has stopped. Transfer control from the gait to the
  // four holds, without altering pose, pad anchors or muscle activation.
  sim.solve.stance = sim.solve.swing = false
  if (method === 'height') wb.desired.y = sim.trunk.y
  // The IK target extends the limb below the hold. Match the initial
  // extension without copying the extra distance into the measured pose.
  if (method === 'press' || method === 'short') wb.desired.y = sim.trunk.y - HOLD_PRESS
  const fixed = method === 'fixed' || method === 'height'
  const frames = fixed ? Math.round(hz * 0.4) : Math.ceil(hz * 1.5)
  let still = 0
  const need = Math.ceil(quiet * hz)
  for (let i = 0; i < frames; i++) {
    const aimWeight = ramp ? minJerk((transfer.steps / 720 + 1 / hz) / ramp) : 1
    wb.step(1 / hz, { aimWeight })
    // The first frame has no preceding centre of mass to differentiate.
    still = i && Math.hypot(...wb.state.comV) < 0.08 ? still + 1 : 0
    if (!fixed && stable >= 72 && still >= Math.max(1, need)) break
  }
  const delay = transfer.steps / 720
  const comSpeed = Math.hypot(...wb.state.comV)
  const ready = stable >= 72 && comSpeed < 0.08 && still >= need
  const before = sim.limbs.map(l => [l.end[0], l.end[2], l.force[1]])
  const start = sim.time
  let firstFree = null, firstLoss = null
  const heelOffset = (before[0][1] + before[2][1]) / 2 - wb.goals.holds.hindL[2]
  const posture = method === 'short' ? { ...highPosture, back: 0.025 } : highPosture
  if (shift) {
    if (method !== 'short' || !(Number.isFinite(shift.start) && shift.start>=0 &&
      Number.isFinite(shift.duration) && shift.duration>0)) throw RangeError('Invalid posture timing')
    posture.start=shift.start
    posture.duration=shift.duration
  }
  beforeReach?.(stance)
  // Test the reach even on a timeout. Keep its verdict separate from
  // readiness so a successful catch cannot erase an unsupported transfer.
  const trial = postureTrial({ side, hz, mass: 35.5, point: [side * 0.27, 0.8, 0.88], posture, aim },
    (a, phase) => {
      observe?.(a, phase)
      if (!a.loaded(sim.limb(a.name))) {
        if (firstFree === null) firstFree = sim.time - start
        if (!firstLoss && sim.limbs.some(l => l.name !== a.name && !a.loaded(l))) {
          firstLoss = { time: sim.time - start, phase, forces: sim.limbs.map(l => l.force[1]) }
        }
      }
    }, stance)
  const ok = trial.pass && ready && !transfer.low
  if (Math.abs(sim.time - start - 7) > 1e-7) throw new Error('Broken simulation clock')
  return { method, top, phase, extra, actualPhase, walk, atStop, transfer, delay, stable, comSpeed, ready,
    before, heelOffset, firstFree, firstLoss, trial, ok }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rows = []
  for (const top of [1.5, 1.1, 1.9]) {
    const reference = top === 1.5
    const methods = reference ? ['height', 'fixed', 'gate', 'press', 'short'] : ['fixed', 'short']
    for (const method of methods) for (const hz of [60, 72, 90]) for (const side of [-1, 1]) {
      for (const offset of [0, 0.25, 0.5, 0.75]) {
        rows.push(stopTrial({ method, top, hz, side, phase: reference ? offset : offset + 0.125 }))
      }
    }
  }
  console.log(JSON.stringify(rows, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v))
}
