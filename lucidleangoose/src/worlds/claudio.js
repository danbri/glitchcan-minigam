// A standing observer. The world supplies candidate positions in metres, in
// the animal's frame (+Z ahead). Attention sets goals, never joint angles.
import { Vector3 } from 'three'
import { position } from '../engine/atlas/company.js'
import { readAnatomy, innerChannels, innerFieldDoc } from '../engine/characters/anatomy-view.js'
import { compileField } from '../engine/field-program.js'
import { createClaudioBody, claudioScale as scale, CLAUDIO } from './claudio-body.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export function lookout() {
  const memory = new Map()
  let target = null
  return (dt, stimuli) => {
    let best = 0.15,
      focus = null
    for (const { id, point, salience = 1 } of stimuli) {
      const [x, y, z] = point
      const range = Math.hypot(x, y, z)
      const m = memory.get(id) ?? { point, habituation: 0 }
      const change = Math.hypot(...point.map((v, i) => v - m.point[i]))
      const motion = dt > 0 ? Math.min(1, change / dt) : 0
      const looking = id === target
      m.point = [...point]
      m.habituation = clamp(m.habituation + dt * (looking ? 0.38 : -0.24) - 0.6 * change, 0, 1)
      memory.set(id, m)
      // Approximate cue visibility. No depth readback or claim of sight
      // through arbitrary occluders. Ignore far and behind-the-head cues.
      if (range > 6 || range < 0.04 || z < 0.12 * range) continue
      const score =
        (salience * (1 + 1.5 * motion) * (1 - 0.91 * m.habituation)) / (0.45 + range) +
        (looking ? 0.09 : 0)
      if (score > best) {
        best = score
        focus = {
          id,
          range,
          yaw: clamp(Math.atan2(x, z), -0.82, 0.82),
          pitch: clamp(Math.atan2(y, Math.hypot(x, z)), -0.23, 0.26),
        }
      }
    }
    target = focus?.id ?? null
    return focus ?? { id: null, range: null, yaw: 0, pitch: 0 }
  }
}

// Keep the actual flexor line and the two bones it pulls on visible.
// The other tissues would cover the calcaneus from the side.
export function hindlimbs(sim) {
  const a = readAnatomy(sim, { id: 'claudio', name: 'Claudio', height: 0.6 * scale })
  a.muscles = a.muscles.filter((m) => m.proximal)
  a.tendons = a.tendons.filter((t) => a.muscles.some((m) => m.id === t.muscle))
  a.fat = []
  for (const m of a.muscles) {
    // The calcaneal tuber belongs to the distal link. Show the actual
    // offset of the insertion from the axis rather than stretching a
    // straight tendon to the pivot. Also show the femoral offset.
    for (const [joint, b] of [
      [m.proximal.joint, m.origin],
      [m.joint, m.insertion],
    ]) {
      const pivot = a.joints.find((j) => j.id === joint).at
      a.bones.push({ id: 'lever.' + joint, a: pivot, b, r1: 0.008 * scale, r2: 0.004 * scale })
    }
    const line = a.tendons.filter((t) => t.muscle === m.id)
    const midpoint = m.origin.map((x, i) => (x + m.insertion[i]) / 2)
    line[0].b = line[1].a = midpoint
  }
  return a
}

export function claudio(anatomy = false) {
  const body = createClaudioBody()
  const { sim } = body
  const program = compileField(anatomy ? innerFieldDoc(hindlimbs(sim)) : body.field)
  const attend = lookout()
  let last,
    focus,
    channels = {}
  const stats = { withersM: CLAUDIO.height, massKg: CLAUDIO.mass }
  function pose(time, candidates) {
    // A posed animal supplies the main, mirror and light passes. Never
    // integrate three times. A long absence from the pier starts a new look.
    if (time === last) return
    const dt = last == null || time < last || time - last > 1 ? 0 : time - last
    last = time
    const cues = candidates.map(({ id, point, salience }) => ({
      id,
      salience,
      point: point.map((v, i) => v - sim.headFrame.origin[i]),
    }))
    focus = attend(dt, cues)
    const drive = {
      free: true,
      look: focus.yaw,
      pose: { neck: sim.body.head.pitch.rest + focus.pitch },
      poseWeight: 1,
    }
    const n = Math.ceil(dt * 60)
    for (let i = 0; i < n; i++) sim.step(dt / n, drive)
    if (anatomy) innerChannels(hindlimbs(sim), channels)
    else body.channels(channels)
    program.update(channels)
    Object.assign(stats, {
      target: focus.id,
      range: focus.range,
      goal: focus.yaw,
      yaw: sim.yaw.angle,
      paws: sim.limbs.filter((l) => l.contact && l.force[1] > 0).length,
      loads: Object.fromEntries(sim.limbs.map((l) => [l.name, l.force[1]])),
      calves: sim.muscles
        .filter((m) => m.twoHinge)
        .map((m) => ({
          name: m.name,
          force: m.force,
          stifleNm: m.route.proximalArm * m.force,
          hockNm: m.arm * m.force,
        })),
    })
  }
  return { program, pose, stats, sim }
}

export const legViews = {
  stifle: [[-931.53, 4.385, 20.283], [-931.266, 4.32, 19.681], 0.39],
  structure: [[-931.68, 4.81, 20.974], [-931.04, 4.45, 19.82], 0.38],
}
export const dogViews = {
  // Back away from the muzzle to avoid enlarging the skull relative to the hips.
  claudio: [[-930.72, 4.71, 21.55], [-931.0, 4.46, 19.87], 0.28],
  profile: [[-931.886, 4.55, 21.24], [-931.045, 4.46, 19.82], 0.305],
  tail: [[-932.76, 4.716, 20.12], [-931.16, 4.445, 19.8], 0.29],
  lookout: [[-931.33, 4.74, 21.85], [-930.53, 4.46, 19.91], 0.344],
}

// Tap the same wildlife list the river already draws. Use each actor's
// current transform, including the gull's perch height and the pier level.
export function pierDog(actors, deck, anatomy) {
  const dog = claudio(anatomy)
  const neighbours = actors.slice()
  const actor = position(
    {
      name: 'Claudio',
      animal: 0.6 * scale,
      program: dog.program,
      pose(t, frame) {
        // The river's hit codes label species. The perched and flying gull
        // share a code but must never share motion or habituation history.
        const cues = neighbours.map((a, i) => ({
          id: a.name + ' ' + (i + 1),
          point: new Vector3(0, a.name === 'Fox' ? 0.32 : 0.12, 0)
            .applyMatrix4(a.matrix)
            .applyMatrix4(this.inverse)
            .toArray(),
        }))
        cues.push({
          id: 'viewer',
          point: new Vector3(...frame.eye).applyMatrix4(this.inverse).toArray(),
          salience: 0.88,
        })
        dog.pose(t, cues)
      },
    },
    4,
    -931.04,
    19.82,
    1.03,
  )
  actor.matrix.elements[13] = deck
  actor.inverse.copy(actor.matrix).invert()
  actors.push(actor)
  return dog
}
