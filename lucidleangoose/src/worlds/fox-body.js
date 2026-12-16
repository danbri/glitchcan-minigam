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
import { tetrapodBody, individual, withAbduction } from '../engine/characters/tetrapod.js'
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
const FOX_SPEC = {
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
  // peak forces in body weights per joint (shoulder or hip, elbow or knee, carpus or hock). The generated moment arms
  // are 0.4 to 0.8 of a segment's radius (a few millimetres), so the forces are large: a joint's peak torque is what
  // counts. The shoulder and hip keep 16 (not sourced; never above 0.8 of their capacity in a gallop, measured); the
  // elbow, knee, carpus and hock of each pair are set from the gallop's stance moments (foxStrength below, GALLOP)
  muscle: { force: [16, 12, 8], neck: 0.5, reflexAt: [16, 12, 8] },
  // the legs' abduction joint (withAbduction; + away from the midline, rad): a canid's limbs swing near the sagittal
  // plane (de Souza Junior et al. 2018: the Pampas fox's fore limb muscles favour sagittal motion over abduction), so
  // a small range; strength in body weights per abductor or adductor (moment arm 0.1 of the leg)
  abduct: { fore: { rest: 0, lo: -0.3, hi: 0.5 }, hind: { rest: 0, lo: -0.3, hi: 0.5 }, strength: 2 },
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
}

/**
 * The gallop that sets the limb muscles' strength (docs/fox-body-20261216.md, section 8; the sources there):
 * foreShare, the fore pair's share of the body weight's impulse in a steady gallop (Walter and Carrier 2009, J Exp
 * Biol 212: 56 to 64 per cent); duty, the stance share at the top gallop (GAITS below, 4 m/s and up); reserve, the
 * named factor: a joint's peak isometric torque over its peak stance moment in that gallop.
 */
export const GALLOP = Object.freeze({ foreShare: 0.6, duty: 0.28, reserve: 2 })

/**
 * Peak forces (body weights, spec.muscle.fore / .hind) of the elbow or knee and the carpus or hock, from the stance
 * moments of the gallop: each limb of a pair carries half the pair's share of the weight's impulse in its stance, as a
 * half sine (peak pi/2 of the mean), the force vertical at the paw; the moment about a joint is that force times the
 * joint's distance along the body from the paw in the rest pose (FOX_REST: the drawn fox's skeleton). The extensor's
 * peak force is reserve x moment / its moment arm (the generated one); the flexor keeps its ratio (1 : 1.2). The
 * first joint keeps spec.muscle.force[0]: its moments come from the fore-aft forces, which no source here gives.
 * Returns { fore, hind, table } (table: the derivation, per joint).
 */
export function foxStrength(spec = FOX_SPEC, { foreShare, duty, reserve } = GALLOP) {
  const body = tetrapodBody(spec)
  const M = body.trunk.mass + body.limbs.reduce((s, l) => s + l.segments.reduce((a, g) => a + g.mass, 0), 0) + body.head.mass
  const W = spec.mass * 9.81
  const out = { fore: [...spec.muscle.force], hind: [...spec.muscle.force], table: [] }
  for (const [pair, names, share] of [
    ['fore', ['Shoulder', 'Elbow', 'Wrist', 'ForePaw'], foreShare],
    ['hind', ['Hip', 'Knee', 'Hock', 'HindPaw'], 1 - foreShare],
  ]) {
    const peak = (PI / 2) * (share / 2 / duty) * M * 9.81
    for (let k = 1; k < 3; k++) {
      const lever = Math.abs(FOX_REST[names[k]][2] - FOX_REST[names[3]][2])
      const ext = body.muscles.find((m) => m.joint === pair + 'L' + k && m.sign < 0)
      const moment = peak * lever
      const fmax = (reserve * moment) / ext.r
      out[pair][k] = +(fmax / (1.2 * W)).toFixed(2)
      out.table.push({ joint: names[k], peakN: +peak.toFixed(1), lever: +lever.toFixed(3), momentNm: +moment.toFixed(2), armMm: +(ext.r * 1000).toFixed(1), extensorN: +fmax.toFixed(0), bodyWeights: out[pair][k], before: spec.muscle.force[k] })
    }
  }
  return out
}

const STRENGTH = foxStrength()
export const RED_FOX = Object.freeze({ ...FOX_SPEC, muscle: { ...FOX_SPEC.muscle, fore: STRENGTH.fore, hind: STRENGTH.hind } })

// The stance contact (anatomy.js body.contact.solve: a planted paw holds in the world, the stance legs carry the
// weight through their joints and muscles, the swing follows a planned path); false: the older penalty springs.
// Values measured with scripts/fox-slip.mjs --sim (docs/ground-contact-20261216.md; skill whole-body, "Stance contact");
// the gait clock from touchdown (touch), the swing's servo, damping and path from a search that also counted the
// swing's ringing, over three seeds, checked on three others (docs/fox-body-20261216.md section 9)
export const FOX_SOLVE = Object.freeze({
  iterations: 3, soft: { k: 20, c: 4 }, trunkDamping: 21, reflex: 0.79, null: 0.3, swing: true, profile: 1, press: 0,
  touch: { at: 0.83 }, swingServo: 4.3, swingReflex: 0.62, swingDamping: 4.1, lead: 0.05, peak: 0.56, lift: 0.35, swingReach: 0.31,
})

// Gaits by speed (the sparring fox's m/s): the lateral walk, the trot, the rotary gallop. Offsets in the anatomy's
// limb order (hindL, foreL, hindR, foreR), duty factor and stride (m): foxPose's trot (0.612 m). The gallop keeps
// its stride frequency near 3.3 to 3.6 Hz (Heglund and Taylor 1988, J Exp Biol 138: about 3.5 Hz for a 6 kg
// galloper) and lengthens its stride with speed: 0.8 m at 2.6 m/s, 1.1 m at 4 m/s. foxPose's 1.34 m at 3 m/s
// (2.2 Hz) asked a stance of 0.47 m, past the reach of a rigid-backed fox's legs (docs/fox-body-20261216.md, 7).
// lift (the swing's lift-off, anatomy.js solve options): liftMatch, the share of the ground's speed the paw keeps as it
// lifts, and swingClear, the share of the swing it moves with the ground first. A walking or trotting paw can follow
// the ground back; a galloping paw is at the end of its reach at lift-off and must go up and forward at once
// (docs/fox-body-20261216.md section 9).
const WALK_LIFT = { liftMatch: 1, swingClear: 0.12 },
  GALLOP_LIFT = { liftMatch: 0.4, swingClear: 0.02 }
const GAITS = [
  { at: 0, offsets: [0, 0.25, 0.5, 0.75], duty: 0.65, stride: 0.42, lift: WALK_LIFT },
  { at: 0.7, offsets: [0, 0.5, 0.5, 0], duty: 0.5, stride: 0.612, lift: WALK_LIFT },
  { at: 2.6, offsets: [0, 0.55, 0.1, 0.65], duty: 0.32, stride: 0.8, lift: GALLOP_LIFT },
  { at: 4, offsets: [0, 0.55, 0.1, 0.65], duty: 0.28, stride: 1.1, lift: GALLOP_LIFT },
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

// The legs' abduction joint (whole-body.js withAbduction; spec.abduct { fore, hind, strength }): the limb's plane
// turns about the trunk's forward axis, so a held paw can follow the sideways part of a turn. The fore limb's first
// joint keeps its own upper limit (overhead) and the shoulder muscles their fibres (reach 1): a fox does not climb.
function abducted(body, spec) {
  const a = spec.abduct
  if (!a) return body
  return withAbduction(body, { fore: a.fore, hind: a.hind, strength: a.strength, overhead: spec.fore.segments[0].hi, reach: 1 })
}

/**
 * The fox body of one fight actor (spar-physics.js). seed: per-animal timing. Returns { sim, actor, step(dt),
 * channels(params): the drawn field's channels from the bones (and the face, ears, jaw, brush and coat from
 * sparPose), anatomy({ id, name }): the panel's state from the simulation (readAnatomy), goals: the last inputs }.
 */
export function createFoxBody(actor, { seed = 1, settle = 0.6, spec = RED_FOX, solve: contactSolve = FOX_SOLVE, plant: planted = true } = {}) {
  const ind = individual(seed)
  const body = abducted(tetrapodBody(spec, { individual: ind }), spec)
  // spec.muscle.reflexAt (per joint, body weights): the strength the reflexes were tuned at; a muscle made stronger
  // than it keeps that reflex stiffness (anatomy.js m.gain), so the sourced strength adds capacity, not ringing
  const at = spec.muscle.reflexAt
  // (every muscle gets a gain, so that all the muscle records have one shape: a field on some of them only made the
  // anatomy's hot loop polymorphic, +0.9 MB allocated a frame for seven foxes, measured)
  if (at)
    for (const m of body.muscles) {
      const k = +m.joint.slice(-1),
        per = m.joint.startsWith('fore') ? spec.muscle.fore : m.joint.startsWith('hind') ? spec.muscle.hind : null
      m.gain = per && k >= 0 && k < 3 && per[k] > at[k] ? at[k] / per[k] : 1
    }
  if (contactSolve) body.contact.solve = contactSolve === true ? { ...FOX_SOLVE } : { ...contactSolve, soft: contactSolve.soft && { ...contactSolve.soft }, touch: contactSolve.touch && { ...contactSolve.touch } }
  const sim = createAnatomy(body)
  if (settle) sim.settle(settle)
  const limbs = sim.limbs
  const chainOf = limbs.map((l) => hypot(l.points[0][1] - l.points[3][1], l.points[0][2] - l.points[3][2]))
  const restOf = Object.fromEntries(sim.joints.map((j) => [j.name, j.rest]))
  // each paw's neutral place along the body (the rest pose's end, actor frame z): the drawn swing's foothold is half
  // a stance ahead of it
  const neutral = limbs.map((l) => {
    let phi = 0,
      z = l.attach[2]
    l.segments.forEach((sg, k) => {
      phi += l.joints[k].rest
      z += sin(phi) * sg.length
    })
    return { z }
  })
  const pose = {}
  const keys = [...Object.keys(POSES.crouch), 'neck', 'yaw']
  // turn: the actor's yaw rate in the body's time, about the actor's place (the anatomy's z = -MID_Z), so a held paw
  // turns with the ground under the frame (docs/ground-contact-20261216.md, section 7)
  const input = { speed: 0, alert: 0, look: 0, pose, poseWeight: 0, force: [0, 0, 0], turn: 0, pivot: [0, -MID_Z] }
  let lastYaw = NaN
  const goals = { gait: 'trot', speed: 0, crouch: 0, stretch: 0, curl: 0, rear: 0, reach: 0, held: 0, airborne: false, limp: 0, bite: 0 }
  const tone0 = body.tone,
    reflex0 = body.reflex
  let gaitMix = -1
  // the gait's offsets, duty, stride and the first joints' sweep, by the speed (m/s of the sparring fox)
  function setGait(v) {
    const x = clamp(v, 0, GAITS[GAITS.length - 1].at)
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
    const so = sim.solve
    if (so)
      for (const k of ['liftMatch', 'swingClear']) so[k] = a.lift[k] + (b.lift[k] - a.lift[k]) * u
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
  // ---- planted paws (what is drawn) -------------------------------------------------------------------------------
  // The drawn paws follow the gait's own clock (each limb's CPG phase and duty) on the world's ground: in stance a paw
  // stays at the world point where it was set down, while the actor's frame moves, turns and scales under it
  // (spar-physics.js moves the actor; a pack fox is drawn `size` times larger and runs in Froude time); in the swing
  // it goes on an arc from where it lifted to its next foothold, half a stance ahead of its neutral place. When the
  // fight moves a fox that is not walking (a turn on the spot, a shove, a side step), a paw that is out of reach or
  // far from under its girdle takes a step of its own (STEP seconds of the body's time, at most one fore and one
  // hind paw at once) to its neutral place. Each limb is turned to reach its paw from the simulated girdle: two links
  // in the limb's plane, the paw segment's angle to the vertical kept or changed by the least that reaches, and a lean
  // across of at most LEAN. A paw out of reach that cannot step slides by the least that reaches. This is a pose for
  // the drawing and the anatomy panel: it is put back before the next step, so the dynamics stay the simulation's
  // (its paws still move in stance: the gait's lag, bounces). A limb the fight takes (reach, held, the air) is drawn
  // as simulated, with SETTLE seconds of blend each way. Measured by scripts/fox-slip.mjs; skill tetrapods, "The fox".
  const SETTLE = 0.08,
    STEP = 0.2,
    FAR = 0.07
  const plant = limbs.map(() => ({ on: false, step: -1, x: 0, z: 0, sx: 0, sz: 0, w: 0, posed: false, angle: [0, 0, 0], end: [0, 0, 0] }))
  const T = [0, 0, 0],
    W = [0, 0]
  function unpose() {
    for (let i = 0; i < limbs.length; i++) {
      const st = plant[i]
      if (!st.posed) continue
      const l = limbs[i]
      for (let k = 0; k < 3; k++) (l.joints[k].angle = st.angle[k]), (l.end[k] = st.end[k])
      forward(l)
      st.posed = false
    }
  }
  // actor frame (the sparring fox's metres; z of the anatomy) to world (x, z), and back
  let size = 1,
    cy = 1,
    sy = 0
  function toWorld(x, z, o) {
    const lx = size * x,
      lz = size * (z + MID_Z)
    o[0] = actor.position.x + cy * lx + sy * lz
    o[1] = actor.position.z - sy * lx + cy * lz
    return o
  }
  function toActor(x, z, o) {
    const dx = x - actor.position.x,
      dz = z - actor.position.z
    o[0] = (cy * dx - sy * dz) / size
    o[1] = (sy * dx + cy * dz) / size - MID_Z
    return o
  }
  function plantPaws(h) {
    size = actor.size ?? 1
    cy = cos(actor.yaw ?? 0)
    sy = sin(actor.yaw ?? 0)
    const g = body.gait,
      D = g.duty
    const S = g.stride * D
    const level = sim.level
    const lift = 0.02 + min(0.08, 0.2 * S)
    for (let i = 0; i < limbs.length; i++) {
      const l = limbs[i],
        st = plant[i],
        nf = neutral[i]
      const taken = goals.airborne || (l.fore && (goals.reach > 0.05 || goals.held > 0.02))
      // the weight of the planted drawing against the simulated limb
      st.w = clamp(st.w + (taken ? -h : h) / SETTLE)
      if (!(st.w > 0)) {
        st.on = false
        st.step = -1
        continue
      }
      const ground = (l.radius ?? 0) + l.support
      const stance = l.phase < D || level < 0.1
      let ax, ay, az
      if (st.step >= 0) {
        // a step of its own: from where it lifted to its neutral place under the girdle, over a low arc
        st.step += h / STEP
        const u = clamp(st.step),
          e = u * u * (3 - 2 * u)
        toWorld(l.attach[0], nf.z + (level < 0.1 ? 0 : S / 4), W)
        if (u >= 1) (st.step = -1), (st.on = true), (st.x = W[0]), (st.z = W[1])
        st.cx = st.sx + (W[0] - st.sx) * e
        st.cz = st.sz + (W[1] - st.sz) * e
        toActor(st.cx, st.cz, W)
        ax = W[0]
        az = W[1]
        ay = ground + 0.03 * sin(PI * u)
      } else if (stance) {
        if (!st.on) {
          // set down where the swing's arc is now (the gait clock starts a stance at the simulated touchdown, before the
          // arc's end: FOX_SOLVE.touch; a set-down elsewhere is a sideways jump), or where the paw is when the gait stops
          if (st.sx === st.sx && st.swing) (st.x = st.cx), (st.z = st.cz)
          else toWorld(l.end[0], l.end[2], W), (st.x = W[0]), (st.z = W[1])
          st.on = true
          st.swing = false
        }
        toActor(st.x, st.z, W)
        ax = W[0]
        az = W[1]
        ay = ground
      } else {
        if (st.on || !st.swing) {
          // lift: the swing starts from the held point
          if (!st.on) toWorld(l.end[0], l.end[2], W), (st.x = W[0]), (st.z = W[1])
          st.on = false
          st.swing = true
          st.sx = st.x
          st.sz = st.z
        }
        const u = clamp((l.phase - D) / (1 - D)),
          e = u * u * (3 - 2 * u)
        // the next foothold: the neutral paw half a stance ahead (actor frame now, in the world)
        toWorld(l.attach[0], nf.z + S / 2, W)
        st.fx = W[0]
        st.fz = W[1]
        st.cx = st.sx + (W[0] - st.sx) * e
        st.cz = st.sz + (W[1] - st.sz) * e
        toActor(st.cx, st.cz, W)
        ax = W[0]
        az = W[1]
        ay = ground + level * lift * sin(PI * u)
      }
      // blended with the simulated paw while the fight hands the limb over
      if (st.w < 1) {
        ax = l.end[0] + (ax - l.end[0]) * st.w
        ay = l.end[1] + (ay - l.end[1]) * st.w
        az = l.end[2] + (az - l.end[2]) * st.w
      }
      for (let k = 0; k < 3; k++) (st.angle[k] = l.joints[k].angle), (st.end[k] = l.end[k])
      const planted = st.on && st.step < 0
      // a planted paw of a fox that is not walking steps when it is far from under its girdle or out of reach (in the
      // gait it slides instead, so that the gait's rhythm stays)
      const still = planted && level < 0.1
      if (still && (hypot(ax - l.attach[0], az - nf.z) > FAR || !reachPaw(l, ax, ay, az, true)) && canStep(i)) {
        st.step = 0
        st.on = false
        st.sx = st.x
        st.sz = st.z
      }
      if (!reachPaw(l, ax, ay, az)) {
        // out of reach: toward the simulated paw by the least that reaches (bisection); a planted paw slides there
        let lo = 0,
          hi = 1
        for (let n = 0; n < 8; n++) {
          const w = (lo + hi) / 2
          if (reachPaw(l, ax + (l.end[0] - ax) * w, ay + (l.end[1] - ay) * w, az + (l.end[2] - az) * w, true)) hi = w
          else lo = w
        }
        ax += (l.end[0] - ax) * hi
        ay += (l.end[1] - ay) * hi
        az += (l.end[2] - az) * hi
        if (hi >= 1 || !reachPaw(l, ax, ay, az)) continue
        if (planted) toWorld(ax, az, W), (st.x = W[0]), (st.z = W[1])
      }
      st.posed = true
      forward(l, l.ab ? lean[i] : 0)
      // across: a limb with no abduction joint leans out or in so that the paw is at the point's x too (the sagittal
      // joints cannot); the lean grows along the limb from the girdle. An abducted limb's plane already goes through it.
      if (!l.ab) for (let k = 1; k <= 3; k++) l.points[k][0] = l.attach[0] + ((T[0] - l.attach[0]) * k) / 3
      sim.trunkPoint(l.points[3], l.end)
      // the panel's muscles on this limb follow the drawn bones
      for (const m of musclesOf[i]) {
        if (m.origin.frame === l.name) sim.segmentPoint(l.name, m.origin.seg, m.origin.t, m.origin.off, m.o)
        if (m.insertion.frame === l.name) sim.segmentPoint(l.name, m.insertion.seg, m.insertion.t, m.insertion.off, m.i)
      }
    }
  }
  // at most one fore and one hind paw step at once
  function canStep(i) {
    for (let j = 0; j < limbs.length; j++) if (j !== i && plant[j].step >= 0 && limbs[j].fore === limbs[i].fore) return false
    return true
  }
  const musclesOf = limbs.map((l) => sim.muscles.filter((m) => m.shape && (m.origin?.frame === l.name || m.insertion?.frame === l.name)))
  // actor frame to the trunk's frame (anatomy.js trunkToActor inverted: translate, unroll, unpitch)
  function toTrunk(x, y, z, o) {
    const t = sim.trunk
    x -= t.x
    y -= t.y
    z -= t.z
    const cr = cos(-t.roll),
      sr = sin(-t.roll)
    const x1 = x * cr - y * sr,
      y1 = x * sr + y * cr
    const cp = cos(-t.pitch),
      sp = sin(-t.pitch)
    o[0] = x1
    o[1] = y1 * cp - z * sp
    o[2] = y1 * sp + z * cp
    return o
  }
  // the limb's points from its joint angles (anatomy.js limbForward: no splay; with abduction the chain is laid out in
  // its plane, l.plane, and turned about the root by the abduction angle into l.points)
  function forward(l, across = 0) {
    let phi = 0
    const pts = l.plane ?? l.points
    for (let k = 0; k < 3; k++) {
      phi += l.joints[k].angle
      const p = pts[k],
        q = pts[k + 1]
      q[0] = p[0] + across / 3
      q[1] = p[1] - cos(phi) * l.segments[k].length
      q[2] = p[2] + sin(phi) * l.segments[k].length
      l.joints[k].phi = phi
    }
    if (l.ab) {
      const th = l.side * l.ab.angle,
        c = cos(th),
        s = sin(th),
        r = l.attach
      l.abc = c
      l.abs = s
      for (let k = 0; k < 4; k++) {
        const x = pts[k][0] - r[0],
          y = pts[k][1] - r[1]
        l.points[k][0] = r[0] + x * c - y * s
        l.points[k][1] = r[1] + x * s + y * c
        l.points[k][2] = pts[k][2]
      }
    }
  }
  // the joint angles that put the limb's end at a point: in the limb's plane the paw segment keeps its angle to the
  // vertical if it can, else the nearest angle (steps of 0.1 rad, up to 1.5) for which the two upper links reach and
  // every joint is inside its limits; across, the limb leans. False (and no change) when none does.
  const IK = [0, 0, 0]
  function solve(l, y, z, phi2) {
    const s = l.segments,
      J = l.joints,
      r = l.attach
    const wy = y + cos(phi2) * s[2].length - r[1],
      wz = z - sin(phi2) * s[2].length - r[2]
    const L0 = s[0].length,
      L1 = s[1].length
    const d = hypot(wy, wz)
    if (d > 0.999 * (L0 + L1) || d < Math.abs(L0 - L1) + 1e-4) return false
    const sg = J[1].rest >= 0 ? 1 : -1
    IK[0] = atan2(wz, -wy) - sg * acos(clamp((L0 * L0 + d * d - L1 * L1) / (2 * L0 * d), -1, 1))
    IK[1] = sg * (PI - acos(clamp((L0 * L0 + L1 * L1 - d * d) / (2 * L0 * L1), -1, 1)))
    IK[2] = phi2 - IK[0] - IK[1]
    for (let k = 0; k < 3; k++) if (IK[k] < J[k].lo - 1e-3 || IK[k] > J[k].hi + 1e-3) return false
    return true
  }
  // (x, y, z) of the actor frame; the limb's lean across is at most LEAN at the paw. test: only try, change nothing.
  // An abducted limb keeps its simulated abduction: the point is taken into that turned plane, and the lean is across
  // the plane (lean[i]); turning the plane through the point instead asked for more length than the stance has.
  const LEAN = 0.06
  const lean = limbs.map(() => 0)
  function reachPaw(l, x, y, z, test = false) {
    toTrunk(x, y, z, T)
    const r = l.attach
    let py = T[1],
      px = T[0] - r[0]
    if (l.ab) {
      const th = l.side * l.ab.angle,
        c = cos(th),
        s = sin(th),
        dy = T[1] - r[1]
      py = r[1] - px * s + dy * c
      px = px * c + dy * s
    }
    if (Math.abs(px) > LEAN) return false
    const J = l.joints
    const phi2 = J[0].angle + J[1].angle + J[2].angle
    let ok = false
    for (let n = 0; n <= 30 && !ok; n++) ok = solve(l, py, T[2], phi2 + (n & 1 ? 1 : -1) * Math.ceil(n / 2) * 0.1)
    if (ok && !test) {
      for (let k = 0; k < 3; k++) J[k].angle = IK[k]
      lean[limbs.indexOf(l)] = px
    }
    return ok
  }
  return {
    sim,
    body,
    goals,
    plant,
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
      unpose()
      goalsFrom(actor, k)
      const yawNow = actor.yaw ?? 0
      const dy = yawNow === yawNow && lastYaw === lastYaw ? Math.atan2(sin(yawNow - lastYaw), cos(yawNow - lastYaw)) : 0
      lastYaw = yawNow
      // (a turn faster than 6 rad/s is a snap of the fight's script, not a walk: the paws are not carried round)
      input.turn = goals.airborne ? 0 : clamp((dy / dt) * k, -6, 6)
      sim.step(min(0.05, dt) / k, input)
      if (planted) plantPaws(min(0.05, dt) / k)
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
