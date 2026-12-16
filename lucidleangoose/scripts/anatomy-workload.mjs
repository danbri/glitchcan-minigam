// Identical fixed walk, duel and binary trace in Node and Chromium.
import { bodyParams, cycleLength, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createPersonBody } from '../src/engine/characters/person-body.js'
import { createFoxBody } from '../src/worlds/fox-body.js'
import { createSparring } from '../src/worlds/spar-physics.js'

export const warmup = 500, frames = 500

export function fixedActors(actor) {
  if (!['person', 'fox', 'mixed'].includes(actor)) throw Error('Choose person, fox or mixed')
  const dt = 1 / 60
  const b = bodyParams(11, { age: 35 })
  const person = actor === 'fox' ? null : createPersonBody(b)
  const fox = actor === 'person' ? null : createFoxBody(createSparring().actors[0], { seed: 1 })
  const pose = new Float32Array(JOINT_COUNT * 3)
  const state = {
    phase: b.phase0, dt, speed: b.pace, x: 0, z: 0, heading: 0, groundL: 0, groundR: 0,
    walk: 1, sit: 0, talk: 0, browse: 0, carry: 0, lookYaw: 0, lookPitch: 0, t: 0,
  }
  function frame(i) {
    if (person) {
      state.z += b.pace * dt
      state.phase += b.pace * dt / cycleLength(b, b.pace)
      state.t = i * dt
      poseInto(pose, b, state)
      person.update(pose, state)
    }
    fox?.step(dt)
  }

  // Include every measured frame. Keep the trace work outside the timed and heap-delta interval.
  function trace({ sim }, hash) {
    const values = Object.values(sim.trunk)
    for (const j of sim.joints) values.push(j.angle, j.rate, j.inertia, j.torque)
    for (const l of sim.limbs) {
      values.push(l.phase, ...l.end, ...l.force, l.contact ? 1 : 0)
      if (l.contact) values.push(...l.contact)
    }
    for (const m of sim.muscles) values.push(m.a, m.u, m.force)
    if (!values.every(Number.isFinite)) throw Error('Nonfinite body state')
    hash.update(Float64Array.from(values))
  }
  function record(hash) {
    if (person) {
      hash.update(pose)
      trace(person, hash)
    }
    if (fox) trace(fox, hash)
  }
  return { frame, record }
}
