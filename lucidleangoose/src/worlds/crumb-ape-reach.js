// Reach with a free trunk. The scene can ask the arm to go to a point.
// The contact solver and muscles still decide where the limb actually goes.
import { createWholeBody, limbIK, minJerk, withAbduction } from '../engine/characters/whole-body.js'
import { createCrumbleC, CRUMBLE_SOLVE } from './crumble-c-body.js'
import { streetApeBody } from './crumb-ape-body.js'
import { createPadPress } from '../engine/characters/pad-press.js'

// A standing start for the reach study. Estimate the compression for four
// equally loaded pads. The ordinary gravity solve then redistributes weight.
export function apeGroundPose(body, holds) {
  const sink = body.trunk.mass * 9.81 / (body.limbs.length * body.contact.k * CRUMBLE_SOLVE.soft.k)
  const angles = {}
  for (const l of body.limbs) {
    const [x, y, z] = holds[l.name]
    // Aim the arm at the point on the folded knuckles. Rotate the last
    // link and its limits into that frame for IK only, then undo the offset.
    const pad = l.sole?.[0]
    const offset = pad?.offset ?? 0
    let chain = l
    if (pad) {
      const [a, b, tip] = l.segments
      chain = { ...l, segments: [a, b, { ...tip, length: pad.length, splay: 0,
        rest: tip.rest + offset, lo: tip.lo + offset, hi: tip.hi + offset }] }
    }
    const target = [x, y + l.radius - body.trunk.height - sink, z]
    const q = limbIK(chain, target, null, { wide: false }).angles
    q[l.name + '2'] -= offset
    Object.assign(angles, q)
  }
  return angles
}

// A single rig for walking and reaching. Construct once, before settling.
export function createApeStance({ base = streetApeBody(), inclusive = true, grounded = false, mode = 'feedback' } = {}) {
  const body = withAbduction(base)
  const holds = {}
  for (const l of body.limbs) holds[l.name] = [l.side * (l.fore ? 0.366 : 0.221), 0, l.fore ? 0.45 : -0.26]
  const groundPose = grounded ? apeGroundPose(body, holds) : null
  const sim = createCrumbleC({ body, groundPose, settle: 0, solve: { ...CRUMBLE_SOLVE, stance: mode === 'stance' } })
  const wb = createWholeBody(sim, { stand: 0.88, shift: 0.6, settle: 0.16, margin: 0.04, shiftPeriod: 0.55,
    totalMass: inclusive ? body.trunk.mass : null })
  wb.goals.surface = () => 0
  wb.goals.holds = holds
  return { sim, wb }
}

// An existing stance carries all contacts, velocities and muscle state.
// Only a new body gets the three-second settle.
export function createApeReach(options, stance) {
  const { hz, mode = 'feedback', side, point, lean = 0.025,
    releaseLean = true, limit = 0.1, posture, aim, settleHz = hz } = options
  const { sim, wb } = stance ?? createApeStance(options)
  if (!stance) {
    if (!(Number.isFinite(settleHz) && settleHz > 0)) throw new RangeError('Invalid settle rate')
    wb.settle(3, 1 / settleHz)
  }
  // Keep part of the weight on the supporting hand as the other lifts.
  // 25 mm toward the front edge of the remaining three-point support.
  wb.goals.lean[1] = lean
  const name = side > 0 ? 'foreL' : 'foreR'
  const command = wb.goals.reach[name] = { point: point.slice(), time: 0.44, wait: 0.9 }
  if (aim) {
    const { wrist, fine, track, onAim, support, commit } = aim
    Object.assign(command, { wrist, fine, track, onAim, support, commit })
  }
  const weight = 9.81 * sim.body.trunk.mass
  // Optional target in fractions of body weight for the other knuckle.
  wb.goals.press = aim?.press == null ? null :
    createPadPress(sim, side > 0 ? 'foreR' : 'foreL', aim.press * weight)
  const hand = sim.limb(name)
  const offset = [0, 0.006, 0.027]
  const grip = { limb: name, segment: 2, t: 1, offset }
  const pad = sim.segmentPoint(name, 2, 1, offset)
  const loaded = l => !!l.contact && l.force[1] > 0.01 * weight
  const error = () => Math.hypot(pad[0] - point[0], pad[1] - point[1], pad[2] - point[2])
  let reachTime = 0, frame = 0
  function tick(options) {
    const state = wb.step(1 / hz, options)
    // Centre between the two middle folded fingers. This point differs from
    // the distal segment endpoint in the controller's inverse kinematics.
    sim.segmentPoint(name, 2, 1, offset, pad)
    if (!loaded(hand) && state.going[name]) reachTime += 1 / hz
    // Clear the temporary shift once the arm has swung up. A permanent
    // lean makes the elbow fold too tightly for some high, close targets.
    if (releaseLean) wb.goals.lean[1] = lean * (1 - minJerk((reachTime - 0.75) / 0.5))
    // Blend the next command after the arm has lifted. Back is a change
    // in the balance target (m), pitch is nose down (rad). The trunk is free.
    if (posture) {
      const progress = minJerk((++frame / hz - posture.start) / posture.duration)
      wb.goals.lean[1] = (releaseLean ? wb.goals.lean[1] : lean) - posture.back * progress
      wb.goals.rear = -posture.pitch * progress
    }
    if (mode === 'feedback' && !loaded(hand) && reachTime > 0.65) {
      // Integrate shortfall into the next target (default cap 10 cm per
      // axis). Keep all joint, force and activation limits intact.
      for (let k = 0; k < 3; k++) {
        const bias = command.point[k] - point[k] + (command.gain ?? 3) * (point[k] - pad[k]) / hz
        command.point[k] = point[k] + Math.max(-limit, Math.min(limit, bias))
      }
    }
  }
  return { sim, wb, tick, pad, grip, error, name, weight, loaded }
}
