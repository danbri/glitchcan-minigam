// Three seconds to reach a suspended test weight. Its support lets go
// when Crumb tries to close the grip. Hold until 6 s, then let it fall.
import { createSegmentLoad } from '../engine/characters/segment-load.js'
import { createPointGrip } from '../engine/characters/point-grip.js'
import { createApeReach } from './crumb-ape-reach.js'

export function createApeHold({ hz, side, point, mass, base, mode = 'feedback', maxForce, method,
  gain = 1, period = 0.44, damping }) {
  const reach = createApeReach({ hz, side, point, base, mode })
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
