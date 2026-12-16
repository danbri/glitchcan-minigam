// Reach with a free trunk. The scene can ask the arm to go to a point.
// The contact solver and muscles still decide where the limb actually goes.
import { createWholeBody, minJerk, withAbduction } from '../engine/characters/whole-body.js'
import { createCrumbleC, CRUMBLE_SOLVE } from './crumble-c-body.js'
import { streetApeBody } from './crumb-ape-body.js'

export function createApeReach({ hz, mode = 'feedback', side, point, base = streetApeBody(), inclusive = true, lean = 0.025,
  releaseLean = true, limit = 0.1, posture }) {
  const body = withAbduction(base)
  const sim = createCrumbleC({ body, settle: 0, solve: { ...CRUMBLE_SOLVE, stance: mode === 'stance' } })
  const wb = createWholeBody(sim, { stand: 0.88, shift: 0.6, settle: 0.16, margin: 0.04, shiftPeriod: 0.55,
    totalMass: inclusive ? body.trunk.mass : null })
  wb.goals.surface = () => 0
  for (const l of sim.limbs) wb.goals.holds[l.name] = [l.side * (l.fore ? 0.366 : 0.221), 0, l.fore ? 0.45 : -0.26]
  wb.settle(3, 1 / hz)
  // Keep part of the weight on the supporting hand as the other lifts.
  // 25 mm toward the front edge of the remaining three-point support.
  wb.goals.lean[1] = lean
  const name = side > 0 ? 'foreL' : 'foreR'
  const command = wb.goals.reach[name] = { point: point.slice(), time: 0.44, wait: 0.9 }
  const weight = 9.81 * body.trunk.mass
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
        const bias = command.point[k] - point[k] + 3 * (point[k] - pad[k]) / hz
        command.point[k] = point[k] + Math.max(-limit, Math.min(limit, bias))
      }
    }
  }
  return { sim, wb, tick, pad, grip, error, name, weight, loaded }
}
