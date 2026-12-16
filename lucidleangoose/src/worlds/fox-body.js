// The red fox (Vulpes vulpes) on the shared tetrapod (src/engine/characters/tetrapod.js) and its muscle-driven
// anatomy (anatomy.js): the species table (canid proportions read from the drawn field's rest points, digitigrade
// limbs, joint limits, Hill muscles), and the driver that turns the fight's state (spar-physics.js: one actor of the
// duel or the encounter's pack) into goals for the anatomy - the gait by speed (walk, trot, gallop), the crouch
// before a lunge, the pounce in the air, rearing to box, a fore paw that reaches or is held, the head turned to a
// bite, limp limbs when flung - and reads the drawn field's channels (public/wildlife/fox.json) back from the
// simulated bones. The contact layer between animals stays in spar-physics.js: it moves each animal's centre;
// the anatomy moves its limbs, spine and head under that centre (a treadmill: its own feet carry it at the actor's
// forward speed). Metres of the sparring fox (0.4 m at the shoulder, 6 kg); a pack fox (size 4) runs the same
// body in its own time (Froude: dt / sqrt(size), speed / sqrt(size)) and is drawn 4 times larger.
// Docs: docs/fox-body-20261216.md; skills: skills/tetrapods/SKILL.md (the fox), skills/whole-body/SKILL.md.
import { createAnatomy } from '../engine/characters/anatomy.js'
import { tetrapodBody, individual } from '../engine/characters/tetrapod.js'
import { readAnatomy } from '../engine/characters/anatomy-view.js'
import { sparPose } from './spar-body.js'

const { atan2, hypot, sqrt, sin, cos, acos, min, max, PI } = Math
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x))
const DEG = 180 / PI

/** Rest points of the drawn field (public/wildlife/fox.json), left side (+x); a channel is an offset from these. */
export const FOX_REST = Object.freeze({
  Shoulder: [0.066, 0.337, 0.182],
  Elbow: [0.068, 0.216, 0.123],
  Wrist: [0.059, 0.077, 0.189],
  ForePaw: [0.059, 0.017, 0.21],
  Hip: [0.068, 0.34, -0.186],
  Knee: [0.076, 0.233, -0.087],
  Hock: [0.062, 0.133, -0.26],
  HindPaw: [0.062, 0.017, -0.215],
})
const PELVIS = [0, 0.34, -0.18],
  CHEST = [0, 0.337, 0.125]
// the trunk's centre in the field's frame: midway between the girdles, at the shoulder's height
const MID_Z = (FOX_REST.Shoulder[2] + FOX_REST.Hip[2]) / 2

// A limb's three segments from four rest points (y, z): length and the rest angle (absolute angle from straight
// down, positive forward, minus the parent's: tetrapod.js limbDrop's convention).
function chain(names) {
  const out = []
  let before = 0
  for (let k = 0; k < 3; k++) {
    const a = FOX_REST[names[k]],
      b = FOX_REST[names[k + 1]]
    const dy = b[1] - a[1],
      dz = b[2] - a[2]
    const phi = atan2(dz, -dy)
    out.push({ length: +hypot(dy, dz).toFixed(4), rest: +(phi - before).toFixed(4) })
    before = phi
  }
  return out
}
const FORE = chain(['Shoulder', 'Elbow', 'Wrist', 'ForePaw']),
  HIND = chain(['Hip', 'Knee', 'Hock', 'HindPaw'])

/**
 * The species table (tetrapod.js reads every field; see SLOW_LORIS in loris-body.js). Digitigrade: the third
 * segment is the metacarpus or metatarsus and the toes, and the animal stands on its toes (the paw's pad). The
 * elbow points back and the knee forward. Joint limits are a canid's, approximate (radians, relative to the parent
 * segment; the first joint's from straight down): Fischer and Lilje 2011, "Dogs in Motion", the trot's ranges, and
 * wider for the fight (a protracted shoulder to reach, a folded carpus).
 */
export const RED_FOX = Object.freeze({
  id: 'fox',
  name: 'Red fox',
  description:
    'A red fox (Vulpes vulpes), 0.4 m at the shoulder and 6 kg, built on the shared tetrapod: bones, Hill muscles and tendons simulated every frame (src/worlds/fox-body.js, src/engine/characters/tetrapod.js). Digitigrade limbs; the coat is the drawn field over the bones. Metres, +Z forward.',
  mass: 6,
  trunk: { length: +(FOX_REST.Shoulder[2] - FOX_REST.Hip[2]).toFixed(3), radius: 0.07, shoulderWidth: 2 * FOX_REST.Shoulder[0], hipWidth: 2 * FOX_REST.Hip[0], girdleY: 0, neckY: 0.097, neckForward: -0.004, rear: 0.7, posture: 800, rollPosture: 5000 },
  fore: {
    radius: FOX_REST.ForePaw[1],
    splay: 0,
    paint: 'coat',
    segments: [
      { ...FORE[0], radius: [0.022, 0.016], lo: -1.7, hi: 1.5, sweep: 1, lift: 0.25, raise: 1.9, push: -1 },
      { ...FORE[1], radius: [0.014, 0.011], lo: 0.05, hi: 2.4, lift: 0.7, raise: 1.2, push: -1 },
      { ...FORE[2], radius: [0.01, 0.009], lo: -2.4, hi: 0.5, lift: -0.9, raise: -0.6 },
    ],
  },
  hind: {
    radius: FOX_REST.HindPaw[1],
    splay: 0,
    paint: 'coat',
    segments: [
      { ...HIND[0], radius: [0.028, 0.018], lo: -0.7, hi: 2.0, sweep: 1, lift: 0.3, push: -1 },
      { ...HIND[1], radius: [0.016, 0.012], lo: -2.7, hi: -0.2, lift: -0.6, push: 1 },
      { ...HIND[2], radius: [0.012, 0.01], lo: 0.2, hi: 2.7, lift: 0.5, push: -1 },
    ],
  },
  head: { radius: 0.045, neck: 0.17, pitch: { rest: 2.0, lo: 1.2, hi: 2.7 }, yaw: { lo: -1.3, hi: 1.3 } },
  // peak forces in body weights per joint (shoulder or hip, elbow or knee, carpus or hock). The fiction in numbers:
  // the generated moment arms are 0.4 to 0.8 of a segment's radius (a few millimetres), so a trot that keeps the
  // trunk within 3 cm of its height needs 16, 12 and 8 (6 and fewer: the trunk sinks to the ground; measured)
  muscle: { force: [16, 12, 8], neck: 0.5 },
  fat: [{ name: 'belly', at: { frame: 'trunk', p: [0, -0.045, 0.0] }, radii: [0.045, 0.035, 0.09] }],
  // the trot (diagonal pairs); speed() below moves the offsets, duty and stride to the walk and the gallop
  gait: { stride: 0.612, duty: 0.55, walk: 0.3, offsets: { hindL: 0, foreR: 0, hindR: 0.5, foreL: 0.5 } },
  // Crumble's constants by similarity (tetrapod.js similar), but a stiffer stretch reflex (40, not 14) and a stronger
  // postural reflex of the back (trunk posture 800 and roll 5000 1/s^2, not 236 and 1575): with similarity alone the
  // trot rolled 0.4 rad on its diagonal pairs and the trunk sank 3 to 5 cm (docs/fox-body-20261216.md, section 3)
  control: { reflex: 40 },
  contact: { zeta: 0.8, mu: 1.1 },
  // 1/1200 s (the similarity value is 1/4500 s); a pack fox steps it in its own time, half as often
  substeps: 1 / 1200,
  softSubsteps: 2,
  height: 0.4,
})

// Gaits by speed (the sparring fox's m/s): the lateral walk, the trot, the rotary gallop. Offsets in the anatomy's
// limb order (hindL, foreL, hindR, foreR), duty factor and stride (m): foxPose's trot (0.612 m) and gallop (1.34 m).
const GAITS = [
  { at: 0, offsets: [0, 0.25, 0.5, 0.75], duty: 0.65, stride: 0.42 },
  { at: 0.7, offsets: [0, 0.5, 0.5, 0], duty: 0.5, stride: 0.612 },
  { at: 2.6, offsets: [0, 0.55, 0.1, 0.65], duty: 0.35, stride: 1.34 },
]
// Held poses (joint name: angle, rad), mixed in by weight: the crouch before a lunge, the stretch of a pounce in the
// air, the curl of a flung body. Fore and hind of both sides.
const both = (p) => {
  const o = {}
  for (const [k, v] of Object.entries(p)) (o[k.replace('#', 'L')] = v), (o[k.replace('#', 'R')] = v)
  return o
}
const POSES = {
  crouch: both({ 'fore#0': -0.95, 'fore#1': 1.75, 'fore#2': -0.55, 'hind#0': 1.25, 'hind#1': -2.35, 'hind#2': 2.0 }),
  stretch: both({ 'fore#0': 1.1, 'fore#1': 0.35, 'fore#2': -0.2, 'hind#0': -0.45, 'hind#1': -0.7, 'hind#2': 0.45 }),
  curl: both({ 'fore#0': 0.4, 'fore#1': 1.9, 'fore#2': -1.6, 'hind#0': 1.5, 'hind#1': -2.3, 'hind#2': 2.2 }),
}

/**
 * The fox body of one fight actor (spar-physics.js). seed: per-animal timing. Returns { sim, actor, step(dt),
 * channels(params): the drawn field's channels from the bones (and the face, ears, jaw, brush and coat from
 * sparPose), anatomy({ id, name }): the panel's state from the simulation (readAnatomy), goals: the last inputs }.
 */
export function createFoxBody(actor, { seed = 1, settle = 0.6, spec = RED_FOX } = {}) {
  const ind = individual(seed)
  const body = tetrapodBody(spec, { individual: ind })
  body.contact.stick = process.env.STICK !== '0'
  body.contact.stickAll = process.env.ALL === '1'
  body.contact.stickHold = process.env.HOLD === '1'
  if (process.env.MU) body.contact.mu = +process.env.MU
  if (process.env.SMU) body.contact.stickMu = +process.env.SMU
  if (process.env.GRIP) (body.contact.grip = 1), (body.contact.gripReach = +process.env.GRIP)
  const sim = createAnatomy(body)
  if (settle) sim.settle(settle)
  const limbs = sim.limbs
  const chainOf = limbs.map((l) => hypot(l.points[0][1] - l.points[3][1], l.points[0][2] - l.points[3][2]))
  const restOf = Object.fromEntries(sim.joints.map((j) => [j.name, j.rest]))
  // ---- the foot planner (anatomy.js gait.plan): where each paw should be, as joint set points ----------------
  // stance: on its contact's anchor (which moves with the ground), or on the ground where the plan puts it until it
  // lands; swing: from where it lifted to the next foothold half a stance ahead of its neutral place, over an arc.
  // The plan is read in a level trunk at its standing height, so the legs also hold the trunk up and level.
  const LEAD = +(process.env.LEAD ?? 0.06), SLEAD = +(process.env.SLEAD ?? 0.06), LIFTP = +(process.env.LIFTP ?? 1), PRESS = +(process.env.PRESS ?? 0.004), FRAME = +(process.env.FRAME ?? 1), PLANST = +(process.env.PLANST ?? 1)
  const neutral = limbs.map((l) => {
    let phi = 0,
      z = l.attach[2]
    l.segments.forEach((sg, k) => {
      phi += l.joints[k].rest
      z += sin(phi) * sg.length
    })
    return { z, phi2: phi, lift: null, swing: false }
  })
  sim.trunk.height0 = body.trunk.height
  function planFoot(limb, touching) {
    const i = limbs.indexOf(limb),
      nf = neutral[i]
    const g = body.gait,
      D = g.duty
    const S = g.stride * D
    // a little ahead in the cycle: the muscles' set points lead the paw by about their lag
    const ph = (limb.phase + LEAD) % 1
    const ground = (limb.radius ?? 0) + limb.support - body.trunk.height
    let ty, tz
    if (limb.phase < D) {
      nf.swing = false
      if (PLANST === 0) return null
      if (touching && limb.contact) {
        // the anchor in the trunk's own frame (as it is now): the set points hold the paw where it is planted
        const T = sim.trunk
        const ay = ground + T.height0 - T.y - PRESS,
          az = limb.contact[1] - T.z
        const cp = cos(-T.pitch),
          sp = sin(-T.pitch)
        ty = ay * cp - az * sp
        tz = ay * sp + az * cp
        if (FRAME === 0) (ty = ground - PRESS), (tz = az)
      } else {
        tz = nf.z + S / 2 - (S * min(ph, D)) / D
        ty = ground - PRESS
      }
    } else {
      if (!nf.swing) (nf.swing = true), (nf.lift = limb.end[2] - sim.trunk.z)
      const ps = (limb.phase + SLEAD) % 1
      const u = clamp(ps < D ? 1 : (ps - D) / (1 - D))
      const w = u * u * (3 - 2 * u)
      tz = nf.lift + (nf.z + S / 2 - nf.lift) * w
      ty = ground + (0.02 + min(0.08, 0.2 * S)) * sin(PI * u) ** LIFTP
    }
    return ik(limb, ty, tz, nf.phi2)
  }
  const ikOut = limbs.map(() => [0, 0, 0])
  function ik(limb, ty, tz, phi2) {
    const s = limb.segments,
      J = limb.joints,
      r = limb.attach,
      out = ikOut[limbs.indexOf(limb)]
    const wy = ty + cos(phi2) * s[2].length - r[1],
      wz = tz - sin(phi2) * s[2].length - r[2]
    const L0 = s[0].length,
      L1 = s[1].length
    const d = max(Math.abs(L0 - L1) + 1e-4, min(0.999 * (L0 + L1), hypot(wy, wz)))
    const sg = J[1].rest >= 0 ? 1 : -1
    const phiW = atan2(wz, -wy)
    const al = acos(clamp((L0 * L0 + d * d - L1 * L1) / (2 * L0 * d), -1, 1))
    const be = PI - acos(clamp((L0 * L0 + L1 * L1 - d * d) / (2 * L0 * L1), -1, 1))
    out[0] = clamp(phiW - sg * al, J[0].lo, J[0].hi)
    out[1] = clamp(sg * be, J[1].lo, J[1].hi)
    out[2] = clamp(phi2 - out[0] - out[1], J[2].lo, J[2].hi)
    return out
  }
  if (process.env.PLANT !== '0') body.gait.plan = planFoot
  const pose = {}
  const keys = [...Object.keys(POSES.crouch), 'neck', 'yaw']
  const input = { speed: 0, alert: 0, look: 0, pose, poseWeight: 0, force: [0, 0, 0] }
  const goals = { gait: 'trot', speed: 0, crouch: 0, stretch: 0, curl: 0, rear: 0, reach: 0, held: 0, airborne: false, limp: 0, bite: 0 }
  const tone0 = body.tone,
    reflex0 = body.reflex
  let gaitMix = -1
  // the gait's offsets, duty, stride and the first joints' sweep, by the speed (m/s of the sparring fox)
  function setGait(v) {
    const x = clamp(v, 0, 4)
    if (Math.abs(x - gaitMix) < 0.02) return
    gaitMix = x
    let a = GAITS[0],
      b = GAITS[0],
      u = 0
    for (let i = 1; i < GAITS.length; i++)
      if (x >= GAITS[i - 1].at) (a = GAITS[i - 1]), (b = GAITS[i]), (u = clamp((x - a.at) / (b.at - a.at)))
    // a smooth change of gait over the middle of each interval
    u = u * u * (3 - 2 * u)
    const g = body.gait
    g.duty = a.duty + (b.duty - a.duty) * u
    g.stride = (a.stride + (b.stride - a.stride) * u) * ind.stride
    limbs.forEach((l, i) => {
      // the offset's change takes the short way round the cycle
      let d = b.offsets[i] - a.offsets[i]
      d -= Math.round(d)
      l.offset = a.offsets[i] + d * u
      l.segments[0].sweep = (g.stride * g.duty) / (2 * chainOf[i])
    })
    goals.gait = x < 0.35 ? 'walk' : x < 2 ? 'trot' : 'gallop'
  }
  // a fore paw's reach toward a point (trunk frame of the sparring fox) by its two first joints (law of cosines in
  // the limb's plane), the carpus at `wrist`; written into pose with weight w
  function reachTo(limb, y, z, wrist, w) {
    const r = limb.attach,
      s = limb.segments
    const dy = y - r[1],
      dz = z - r[2]
    const L1 = s[0].length,
      L2 = s[1].length + s[2].length * 0.6
    const d = clamp(hypot(dy, dz), Math.abs(L1 - L2) + 0.01, 0.98 * (L1 + L2))
    const phiW = atan2(dz, -dy)
    const alpha = acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
    const beta = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1))
    // the elbow behind the line from shoulder to paw (it flexes forward: + relative angle)
    mixPose(limb.name + '0', clamp(phiW - alpha, s[0].lo, s[0].hi), w)
    mixPose(limb.name + '1', clamp(beta, s[1].lo, s[1].hi), w)
    mixPose(limb.name + '2', wrist, w)
  }
  let weightSum = 0
  const wsum = {}
  function mixPose(name, angle, w) {
    if (!(w > 0)) return
    pose[name] = (pose[name] ?? 0) + angle * w
    wsum[name] = (wsum[name] ?? 0) + w
    weightSum = max(weightSum, w)
  }
  function goalsFrom(a, k) {
    for (const key of keys) {
      pose[key] = undefined
      wsum[key] = 0
    }
    weightSum = 0
    const size = a.size ?? 1
    const airborne = a.position.y > 0.004 * size || a.mode === 'held' || a.mode === 'thrown'
    const held = a.mode === 'held' ? 1 : clamp(a.caught ?? 0)
    const tumble = clamp(a.tumble ?? 0)
    // the treadmill's speed: the actor's forward speed in the sparring fox's units (a sliding animal does not walk)
    const slide = clamp((a.skid ?? 0) + 0.37 * (a.stagger ?? 0))
    const speed = ((a.speed ?? 0) / k) * (1 - slide) * (1 - tumble)
    const paddle = airborne && held ? 1.2 : 0
    setGait(Math.abs(speed))
    goals.speed = speed
    goals.airborne = airborne
    // the crouch before the lunge; the stretch of a pounce (in the air, the leap); the curl of a flung body
    const crouch = clamp(a.crouch ?? 0) * (airborne ? 0 : 1)
    const stretch = airborne && !held && !tumble ? clamp(a.leap ?? 0) : 0
    const curl = max(tumble, airborne && a.mode === 'thrown' ? 1 : 0)
    goals.crouch = crouch
    goals.stretch = stretch
    goals.curl = curl
    for (const [name, w] of [
      ['crouch', crouch],
      ['stretch', stretch],
      ['curl', curl],
    ])
      if (w > 0.01) for (const [j, v] of Object.entries(POSES[name])) mixPose(j, v, w)
    // a fore paw that reaches (the challenger's paw on the other's shoulder: pawL, pawR, reach) or is held
    const reach = clamp(max(a.pawL ?? 0, a.pawR ?? 0, a.reach ?? 0) * (a.challenger ? 1 : 0.4))
    goals.reach = reach
    goals.held = held
    if (reach > 0.02 && !held) {
      const p = a.contactPoint
      const y = p ? clamp(p.y - sim.trunk.y, -0.25, 0.15) : 0.02
      const z = p ? clamp(p.z + MID_Z, 0.15, 0.45) : 0.35
      for (const l of limbs)
        if (l.fore) {
          const lift = l.side > 0 ? (a.pawL ?? 0) : (a.pawR ?? 0)
          reachTo(l, y, z, -0.4, reach * clamp(0.4 + lift))
        }
    }
    if (held > 0.02) {
      // the held fore paw (the giant's hand or the other's jaw at the wrist): up and forward, the carpus hanging
      const side = (a.grabSide ?? 1) > 0 ? 1 : -1
      for (const l of limbs) if (l.fore && l.side === side) reachTo(l, 0.12, 0.34, -1.2, held)
    }
    // the head: turned to the bite (the other's shoulder or the held point) or the look
    const bite = clamp(max(a.grip ?? 0, a.contactWeight ?? 0, a.jaw > 0.5 ? a.jaw - 0.5 : 0))
    goals.bite = bite
    let look = (a.look ?? 0) * 0.8
    if (a.midpoint && bite > 0.02) look += bite * (atan2(a.midpoint.x, max(0.05, a.midpoint.z)) - look)
    input.look = clamp(look, -1.2, 1.2)
    const neck = restOf.neck - 0.5 * crouch + 0.25 * clamp(a.alert ?? 0) - 0.3 * bite + 0.3 * stretch
    mixPose('neck', neck, 0.6)
    // composed: each joint's mean of its goals; the anatomy mixes it over the gait by the largest weight
    for (const key of keys) if (wsum[key] > 0) pose[key] /= wsum[key]
    for (const key of keys) if (!(wsum[key] > 0)) delete pose[key]
    input.poseWeight = min(1, weightSum)
    // rearing to box (the anatomy's alert: the back muscles lift the front, the fore limbs fold up)
    goals.rear = clamp(a.rear ?? 0) * (airborne ? 0 : 1)
    input.alert = goals.rear
    // limp: a flung or tumbling body loses its tone and reflexes for a moment
    const limp = clamp(max(tumble, a.mode === 'thrown' ? 0.8 : 0))
    goals.limp = limp
    body.tone = tone0 * (1 - 0.7 * limp)
    body.reflex = reflex0 * (1 - 0.75 * limp)
    // in the air the body and its frame fall together: no weight in that frame, and no ground under the feet
    const M = body.trunk.mass
    input.force[1] = airborne ? M * 9.81 : 0
    for (const l of limbs) l.support = airborne ? -1 : 0
    input.speed = airborne ? (paddle || 0) : speed
  }
  return {
    sim,
    body,
    goals,
    get actor() {
      return actor
    },
    set actor(a) {
      actor = a
    },
    /** Goals from the actor's state, then the anatomy for dt seconds (in the body's own time for a large fox). */
    step(dt) {
      if (!(dt > 0)) return
      const k = sqrt(actor.size ?? 1)
      goalsFrom(actor, k)
      sim.step(min(0.05, dt) / k, input)
    },
    /** The drawn field's channels: sparPose for the face, ears, jaw, brush and coat; the limbs and spine from the bones. */
    channels(params) {
      const out = sparPose(actor, params)
      writeLimbs(sim, out, max(actor.grip ?? 0, actor.caught ?? 0))
      return out
    },
    /** The anatomy panel's state: the simulation's own bones, joints, muscles and tendons (anatomy-view.js). */
    anatomy({ id, name, size = 1 } = {}) {
      const s = readAnatomy(sim, { id, name, height: RED_FOX.height })
      s.extra = { mass_kg: +(RED_FOX.mass * size ** 3).toFixed(1), size, shoulder_m: +(RED_FOX.height * size).toFixed(2), gait: goals.gait, goals: { ...goals } }
      s.frame = 'body: metres of the sparring fox, +Y up, +Z forward; the drawn animal is size times this'
      return s
    },
  }
}

// ---- the field's channels from the simulation (no objects: scratch arrays) ------------------------------------
const P = [0, 0, 0]
const NAMES = ['Shoulder', 'Elbow', 'Wrist', 'ForePaw']
const HNAMES = ['Hip', 'Knee', 'Hock', 'HindPaw']
function setOffset(out, key, p, rest, mirror) {
  const o = (out[key] ??= [0, 0, 0])
  o[0] = mirror * p[0] - rest[0]
  o[1] = p[1] - rest[1]
  o[2] = p[2] + MID_Z - rest[2]
}
/**
 * Write the limbs, pelvis and chest channels of the drawn fox (fox.json) from the anatomy's bones, and carry the
 * neck and the brush (sparPose's) with the girdles. out: sparPose's channels, changed in place.
 */
export function writeLimbs(sim, out, hold = 0) {
  for (const l of sim.limbs) {
    const side = l.side > 0 ? 'left' : 'right'
    const names = l.fore ? NAMES : HNAMES
    for (let k = 0; k < 4; k++) {
      sim.trunkPoint(l.points[k], P)
      setOffset(out, side + names[k], P, FOX_REST[names[k]], l.side)
    }
  }
  // the girdles' middles (the spine's ends) against their rest points
  const chest = out.chest,
    pelvis = out.pelvis
  const c0 = chest[0],
    c1 = chest[1],
    c2 = chest[2]
  sim.trunkPoint([0, 0, CHEST[2] - MID_Z], P)
  chest[0] = P[0]
  chest[1] = P[1] - CHEST[1]
  chest[2] = P[2] + MID_Z - CHEST[2]
  const p0 = pelvis[0],
    p1 = pelvis[1],
    p2 = pelvis[2]
  sim.trunkPoint([0, PELVIS[1] - CHEST[1], PELVIS[2] - MID_Z], P)
  pelvis[0] = P[0]
  pelvis[1] = P[1] - PELVIS[1]
  pelvis[2] = P[2] + MID_Z - PELVIS[2]
  // the neck rides on the chest, the brush on the pelvis (their own motion stays sparPose's)
  const n = out.neck
  n[0] += chest[0] - c0
  n[1] += chest[1] - c1
  n[2] += chest[2] - c2
  for (let i = 0; i <= 6; i++) {
    const b = out['brush' + i]
    if (!b) continue
    b[0] += pelvis[0] - p0
    b[1] += pelvis[1] - p1
    b[2] += pelvis[2] - p2
  }
  // the head's turn: the simulated neck rotator's yaw, and the neck's pitch beyond its rest
  const yaw = sim.yaw,
    neck = sim.neck
  // (a held bite keeps sparPose's aim: the jaw must close on the other's wrist)
  const free = 1 - clamp(hold)
  out.headTurn[1] += free * (yaw.angle * DEG - 0.65 * out.headTurn[1])
  out.headTurn[0] += free * (neck.rest - neck.angle) * DEG * 0.6
  return out
}
