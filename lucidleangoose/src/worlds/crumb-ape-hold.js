// Three seconds to reach a suspended test weight. Its support lets go
// when Crumb tries to close the grip. Hold until 6 s, then let it fall.
import { createSegmentLoad } from '../engine/characters/segment-load.js'
import { createPointGrip } from '../engine/characters/point-grip.js'
import { createApeReach } from './crumb-ape-reach.js'

// A posture to try on a heavy, high reach. Keep the unloaded reach as
// the control. Neither the grip nor the muscles gain strength.
export const highPosture = Object.freeze({ start: 1.65, duration: 0.78, back: 0.055, pitch: 0.04 })

export function createApeHold({ hz, side, point, mass, base, mode = 'feedback', maxForce, method, posture,
  gain = 1, period = 0.44, damping, settleHz, grounded, aim }, stance) {
  const reach = createApeReach({ hz, side, point, base, mode, posture, settleHz, grounded, aim }, stance)
  const parcel = mass ? createPointGrip({ mass, target: point, maxForce, method }) : null
  const load = createSegmentLoad(reach.sim, reach.grip, parcel?.step)
  reach.sim.solve.loads = [load]
  const request = { effort: {} }
  const command = reach.wb.goals.reach[reach.name]
  // Pilot setting for this rig. More speed feedback under load without
  // changing the position gain, activation time, joint limits or strength.
  const resistance = damping ?? (1 + 100 * mass / reach.sim.body.trunk.mass)
  let count = 0
  function tick() {
    if (count === 3 * hz) parcel?.close(reach.pad)
    if (count === 6 * hz) parcel?.open()
    const held = parcel?.state === 'held'
    command.time = held ? period : 0.44
    command.damping = held ? resistance : 1
    if (held && gain) {
      load.counterWeight(mass * 9.81 * gain, request.effort)
      reach.tick(request)
    } else reach.tick()
    count++
  }
  return { ...reach, parcel, load, tick }
}
