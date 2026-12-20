// The near people on the shared body engine: a person's anatomy (anatomy.js: bones in reduced coordinates, joints
// with the biped's limits, Hill muscles with activation dynamics and reflexes), built from biped.js BIPED and a
// person's gait.js bodyParams. Stance legs carry the trunk in height, pitch and roll. The planner supplies the
// route, the turn and the opposing twists of the pelvis and shoulder girdle. Goals in, muscle activations out: the gait planner
// (gait.js poseInto) says where each foot is set down and lifted, where the hands go (swing, talk, browse, a crate)
// and where the head looks; this file turns those goals into joint set points by inverse kinematics within the
// joint limits (the anatomy.js layout: abduction at the root, a three-segment chain in its plane), the muscles
// track them (equilibrium-point reflexes plus a joint servo, whole-body.js style), and the pose drawn is what the
// bones did. The mind and the crowd decide; this moves the limbs. No DOM, no three.js.
// Record: docs/people-body-20261216.md; skill goose-crowds, "The near people on the body engine".
import { createAnatomy } from './anatomy.js'
import { BIPED, HEAD_YAW, HEAD_YAW_WALK } from './biped.js'
import { gaitShape, J } from './gait.js'
import { limbMuscles, neckMuscles, similar } from './tetrapod.js'
import { withAbduction } from './whole-body.js'

const { PI, sin, cos, atan2, acos, hypot, max, min, sqrt, abs } = Math
const G = 9.81
const R = PI / 180
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
// the limbs in the anatomy's order (the CPG's): legs are the hind pair, arms the fore pair; +X is the person's left
const LIMBS = [
  ['hindL', 1, false],
  ['foreL', 1, true],
  ['hindR', -1, false],
  ['foreR', -1, true],
]
/** The joints of the gait's skeleton each limb writes: root, middle, end of the second segment, end of the third. */
const OUT = {
  hindL: [J.lHip, J.lKnee, J.lAnkle, J.lToe],
  hindR: [J.rHip, J.rKnee, J.rAnkle, J.rToe],
  foreL: [J.lShoulder, J.lElbow, J.lWrist, -1],
  foreR: [J.rShoulder, J.rElbow, J.rWrist, -1],
}
/** The joint servo of every driven joint (1/s^2, 1/s): 9 Hz, nearly critically damped. At 3.5 Hz a planted foot slid
 * 1.7 cm (median) and 3.7 cm (p95) a step; at 9 Hz 0.6 and 2.1 cm (scripts/person-body-measure.mjs). */
const SERVO = [(2 * PI * 9) ** 2, 2 * 0.9 * 2 * PI * 9]
/** The person's anatomy substep (s). The Froude value from Crumble's 1/720 s is 1/3000 s; 1/600 s tracks as well at a
 * fifth of the cost; 1/400 s let a child's hand ring (a foot slid 6 cm median, 19 cm p95). */
const SUBSTEP = 1 / 600
/** The sole's sink under full body weight (m) before PERSON_SOLVE.soft scales the stiffness W / SINK. */
const SINK = 0.012
/** The sole's sideways grip as a share of its vertical stiffness. */
const KT = 0.05
/** Joint viscosity (1/s, times the joint's inertia). */
const JOINT_DAMPING = 3

/** The share of the servo's damping fed forward at the set point's rate (see update). */
const RATE_FF = 0.5
/** The catch: below the planner's height by this share of the leg an outside spring (CATCH_W rad/s) takes weight. */
const REACH = 0.03
const CATCH = 0.04
const CATCH_W = 10
/**
 * The stance contact (anatomy.js body.contact.solve; docs/ground-contact-20261216.md, section 8): the feet are
 * unilateral contacts with a friction cone, the trunk is carried by the stance legs in height, pitch and roll, and a
 * stance leg's set points come from the stance controller (null-space pull to the planner's angles), not the drive.
 * The swing stays the planner's (drive.angle and the servo). Exported so a test or a measure can change it.
 */
// soft: the sole's spring 4 times stiffer than the body's contact (W / SINK): 3 mm under the full weight. vmc, omega:
// the legs carry a spring on the trunk's height (12 rad/s) toward the planner's pelvis height, its rate fed forward
// (accFF 0: the planner's acceleration, differenced per frame, made the trunk dip 7 cm).
export const PERSON_SOLVE = Object.freeze({ iterations: 3, soft: { k: 4, c: 2, approach: true }, trunkDamping: 1, null: 1, swing: false, profile: 1, press: 0, hold: false, servo: true, vmc: true, omega: 12 })

/**
 * The foot as the anatomy's third leg segment: a line from the ankle joint to a reference point half way to
 * the toe. The contact solver can apply the ground force at any of three points on the sole. The
 * toe gait.js draws (0.85 of the foot ahead of the ankle, 1 cm above the sole) is on the same rigid foot, `toe.offset`
 * further round. A contact at the toe put the whole body weight 0.19 m ahead of the ankle: the ankle's muscles
 * could not hold it and the person sank. Returns { length, rest, toe: { length, offset } } (rad, the anatomy's
 * layout: from straight down, positive forward).
 */
export function footLine(b) {
  const dy = b.ankle - 0.01,
    tz = 0.85 * b.foot,
    mz = 0.5 * tz
  const rest = atan2(mz, dy)
  const at = (z) => ({ length: hypot(z, dy), offset: atan2(z, dy) - rest })
  // The heel, preferred flat support and ball lie 1 cm above the sole. Move the flat support
  // closer to the ankle than the reference point so the foot stays level during loading.
  return { length: hypot(mz, dy), rest, toe: at(tz), sole: [at(-0.2 * b.foot), { ...at(0.12 * b.foot), prefer: 0.005 }, at(0.62 * b.foot)] }
}

/**
 * The biped in the tetrapod table's form (tetrapod.js: fore and hind limbs with three segments each), for a person
 * of body b (gait.js bodyParams, after outfits.js shapeBody). The arms are the fore limbs, the legs the hind limbs.
 * Joint limits in the anatomy's layout: a segment's angle from straight down, positive forward, summed along the
 * chain.
 */
export function bipedSpec(b) {
  const H = b.H,
    Hg = b.girthH ?? H,
    r = BIPED.ranges,
    g = BIPED.girth
  const rad = (k) => g[k].map((x) => x * Hg)
  const foot = footLine(b)
  const hand = b.hand ?? BIPED.lengths.hand * H
  return {
    id: 'person',
    mass: (BIPED.bmi.base + BIPED.bmi.per * (b.weight ?? 0.5)) * Hg * Hg * (H / Hg),
    trunk: { torso: b.torso, neck: b.neck, shoulderY: b.torso - 0.02 * H, shoulderWidth: b.shoulderW, hipWidth: b.hipW },
    fore: {
      radius: 0.03,
      segments: [
        { length: b.upperArm, radius: rad('upperArm'), rest: 0, lo: -r.shoulder.ext * R, hi: r.shoulder.flex * R },
        { length: b.foreArm, radius: rad('foreArm'), rest: 0.26, lo: r.elbow.ext * R, hi: r.elbow.flex * R },
        { length: hand, radius: rad('hand'), rest: 0, lo: -r.wrist.ext * R, hi: r.wrist.flex * R },
      ],
      abduct: { rest: 0.1, lo: -r.shoulder.add * R, hi: r.shoulder.abd * R },
    },
    hind: {
      radius: 0.01,
      segments: [
        { length: b.thigh, radius: rad('thigh'), rest: 0, lo: -r.hip.ext * R, hi: r.hip.flex * R },
        { length: b.shin, radius: rad('shin'), rest: 0, lo: -r.knee.flex * R, hi: r.knee.ext * R },
        { length: foot.length, radius: rad('foot'), rest: foot.rest, lo: foot.rest - r.ankle.plantar * R, hi: foot.rest + r.ankle.dorsi * R },
      ],
      abduct: { rest: 0, lo: -r.hip.add * R, hi: r.hip.abd * R },
    },
    head: {
      radius: b.headR,
      neck: 1.25 * b.headR,
      pitch: { rest: PI, lo: PI - r.neck.flex * R, hi: PI + r.neck.ext * R },
      yaw: { lo: -HEAD_YAW, hi: HEAD_YAW },
    },
    muscle: { force: BIPED.muscle.leg, neck: BIPED.muscle.neck },
    gait: { stride: 1, duty: 0.6, walk: 1, offsets: { hindL: 0, foreR: 0, hindR: 0.5, foreL: 0.5 } },
  }
}

const cyl = (r, l) => 1060 * PI * r * r * l

/** The anatomy body (anatomy.js createAnatomy's input) of a person of body b: the biped on the shared engine. */
export function bipedBody(b, { solve = PERSON_SOLVE } = {}) {
  const spec = bipedSpec(b)
  const M = spec.mass,
    W = M * G
  // Crumble's constants by dynamic similarity, then the biped's own: a stiff postural reflex (the hip extensors
  // hold an upright trunk over two feet; a quadruped's level trunk needs little) and a stiffer sole
  const C = similar(spec)
  const t = spec.trunk
  const inertia = M * (0.08 * b.H * b.H)
  const sole = footLine(b).sole
  const limbs = LIMBS.map(([name, side, fore]) => {
    const L = fore ? spec.fore : spec.hind
    return {
      ...(fore || !solve ? {} : { sole }),
      name,
      side,
      fore,
      offset: spec.gait.offsets[name],
      phase: spec.gait.offsets[name],
      attach: fore ? [side * t.shoulderWidth * 0.5, t.shoulderY, 0] : [side * t.hipWidth * 0.5, 0, 0],
      radius: L.radius,
      segments: L.segments.map((s) => ({ joint: 'hinge', length: s.length, rest: s.rest, lo: s.lo, hi: s.hi, sweep: 0, lift: 0, mass: cyl(s.radius[0] * 0.8, s.length) })),
    }
  })
  // The reference segment ends halfway to the toe. Give the ankle the rotational inertia of
  // twice that length at the same mass. The extra I = m (2L)^2/3 - m L^2/3 applies only here.
  for (const l of limbs) {
    if (l.fore) continue
    const foot = l.segments[2]
    foot.armature = foot.mass * foot.length ** 2
  }
  // arm muscles at the arm's strength (limbMuscles reads spec.muscle.force for the limb it builds)
  // Optional actor parameter. Change peak actuator forces without changing
  // the person's frame, drawn tissue, joint limits or support mass.
  const strength = b.armStrength ?? 1
  if (!Number.isFinite(strength) || strength <= 0) throw RangeError('Invalid arm strength')
  const force = strength === 1 ? BIPED.muscle.arm : BIPED.muscle.arm.map(value => value * strength)
  const armSpec = { ...spec, muscle: { ...spec.muscle, force } }
  const base = [0, t.torso + t.neck, 0]
  const headMass = 1060 * (4 / 3) * PI * spec.head.radius ** 3
  // muscles are not drawn (the clothes hide them): no soft layer, no shapes
  const flat = (m) => ({ ...m, shape: false })
  const muscles = [
    ...limbs.flatMap((l) => limbMuscles(l.fore ? armSpec : spec, l.name, l.side, l.attach, W, C.vmax)),
    ...neckMuscles(spec, base, W, C.vmax),
  ].map(flat)
  const k = W / SINK
  const c = 2 * 0.9 * sqrt(k * (M / 2))
  const body = {
    species: 'person',
    trunk: {
      mass: M,
      height: b.leg,
      inertia: [inertia, inertia],
      damping: C.damping,
      angularDamping: 30,
      posture: 900,
      rollPosture: 900,
      rear: 0,
    },
    head: { base, length: spec.head.neck, mass: headMass, radius: spec.head.radius, pitch: spec.head.pitch, yaw: spec.head.yaw },
    limbs,
    muscles,
    fat: [],
    gait: { stride: 1, duty: 0.6, coupling: 0, walk: 1, offsets: spec.gait.offsets },
    // the sole's grip: soft sideways (a twentieth of the vertical stiffness). The planner sets each planted foot down
    // where it stays; the joints hold it there. A grip as stiff as the support pinned a lagging foot to the ground
    // and the leg could not lift it (docs/people-body-20261216.md)
    contact: { k, c, kt: k * KT, ct: c * KT, mu: 1, ...(solve ? { solve: { ...solve, soft: solve.soft && { ...solve.soft } } } : {}) },
    limits: C.limits,
    // a person's joints are lightly damped (Crumble's 7/s scaled to 28/s here took 15 N m to swing an arm: the
    // shoulder saturated and the hand lagged 12 cm); the servo's own damping holds the set point
    jointDamping: JOINT_DAMPING,
    tone: C.tone,
    reflex: C.reflex,
    reflexRate: C.reflexRate,
    activation: C.activation,
    deactivation: C.deactivation,
    armature: 0,
    substeps: SUBSTEP,
    softSubsteps: 1,
    tissueRate: 1,
  }
  const out = withAbduction(body, { fore: spec.fore.abduct, hind: spec.hind.abduct, strength: 2, overhead: spec.fore.segments[0].hi, reach: 1 })
  out.muscles = out.muscles.map(flat)
  // The hip and knee have extra force in reserve for a long step. Keep the reflex stiffness at its walking value.
  for (const m of out.muscles) {
    const k = m.joint.startsWith('hind') ? Number(m.joint.slice(-1)) : -1
    m.gain = k >= 0 && k < 3 ? BIPED.muscle.reflexAt[k] / BIPED.muscle.leg[k] : 1
  }
  return out
}

/**
 * Solve one limb (anatomy.js layout, trunk frame) to put the end of its second segment at (x, y, z), with the third
 * segment at absolute angle `end` in the limb's plane (null: straight on from the second). The abduction from the
 * target's side offset, then two bones by the law of cosines (bend -1: the knee, forward; +1: the elbow, back),
 * each joint clamped to its limits. Writes angles into out[0..3] (three hinges, abduction). No allocation.
 */
export function chainIK(limb, x, y, z, end, bend, out) {
  const r = limb.attach
  const ab = limb.abduct
  const segs = limb.segments
  const dx = x - r[0],
    dy = y - r[1],
    dz = z - r[2]
  const a = clamp(limb.side * atan2(dx, -dy), ab.lo, ab.hi)
  const th = limb.side * a
  // into the limb's plane: turn back by th about the forward axis
  const Y = -dx * sin(th) + dy * cos(th)
  const L1 = segs[0].length,
    L2 = segs[1].length
  const d = clamp(hypot(Y, dz), abs(L1 - L2) + 0.01, 0.9995 * (L1 + L2))
  const phiW = atan2(dz, -Y)
  const alpha = acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
  const beta = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1))
  const p1 = clamp(phiW - bend * alpha, segs[0].lo, segs[0].hi)
  const t2 = clamp(bend * beta, segs[1].lo, segs[1].hi)
  const t3 = end == null ? segs[2].rest : clamp(end - p1 - t2, segs[2].lo, segs[2].hi)
  out[0] = p1
  out[1] = t2
  out[2] = t3
  out[3] = a
  return out
}

/**
 * One person's near body. update(pose, s) is called each frame the person is near, after gait.js poseInto wrote the
 * planner's pose into `pose` (local frame: +X left, +Y up from the ground under the root, +Z forward). s: { dt,
 * lookYaw, lookPitch (rad), speed and optional pushSpeed (m/s), phase (the planner's), x, z, heading (the root in the world: how the local
 * frame moved since the last frame), groundL, groundR (the ground under each foot, m), sit (0..1) }. It overwrites
 * `pose` with what the bones did, and returns the head's yaw against the body (rad, within the joint's limit).
 * With the stance contact (opts.solve, default PERSON_SOLVE) a walking or standing person stands on its feet: the
 * trunk's height, pitch and roll are the simulation's, carried by the stance legs; a seated person (s.sit) is
 * carried by the seat (the planner's trunk, as without the contact).
 */
export function createPersonBody(b, { solve = PERSON_SOLVE } = {}) {
  const body = bipedBody(b, { solve })
  const sim = createAnatomy(body)
  sim.softOn = 'gpu' // no soft layer (no shaped muscles, no fat): skip its step
  const limbs = body.limbs.map((l) => sim.limb(l.name))
  const names = limbs.map((l) => [l.name + '0', l.name + '1', l.name + '2', l.name + 'a'])
  const legs = limbs.filter((l) => !l.fore)
  const foot = footLine(b), toe = foot.toe
  const offset = (p) => [0, -p.length * cos(p.offset), p.length * sin(p.offset)]
  const toeOff = offset(toe), ballOff = offset(foot.sole[2])
  const toeLength = hypot(toeOff[1] - ballOff[1], toeOff[2] - ballOff[2])
  const angle = {},
    pd = {}
  for (const j of sim.joints) pd[j.name] = SERVO
  const torque = {},
    prev = {},
    prevRate = {}
  const drive = { angle, pd, torque }
  const q = [0, 0, 0, 0]
  const torso = b.torso,
    neckL = b.neck
  // a seated (or contact-free) person's weight is carried by the root (kinematic): no fall within a frame
  const hold = [0, body.trunk.mass * G, 0]
  const drift = [0, 0],
    pivot = [0, 0]
  const input = { speed: 0, look: 0, drive, lean: 0, force: null, turn: 0, drift, pivot }
  let started = false
  let falls = 0
  let assist = 0,
    walked = 0 // the catch's weight share times seconds, and the seconds on the feet
  const catchF = [0, 0, 0]
  let last = null // the root's last world place and heading, and the sway offset
  let lastY = 0,
    lastVy = 0 // the planner's pelvis height and its rate, last frame
  const tmpP = [0, 0, 0],
    tmpQ = [0, 0, 0]

  // actor frame -> a trunk pose's frame (inverse of anatomy.js trunkToActor: rotZ(roll) after rotX(pitch))
  function toTrunk(pose, x, y, z, o) {
    const qx = x,
      qy = y - pose.y,
      qz = z
    const cr = cos(-pose.roll), sr = sin(-pose.roll)
    const ax = qx * cr - qy * sr,
      ay = qx * sr + qy * cr
    const cp = cos(-pose.pitch), sp = sin(-pose.pitch)
    o[0] = ax
    o[1] = ay * cp - qz * sp
    o[2] = ay * sp + qz * cp
    return o
  }

  function update(pose, s) {
    const ox = pose[J.pelvis * 3],
      oz = pose[J.pelvis * 3 + 2]
    const at = (j, k) => pose[j * 3 + k]
    const fresh = !started
    started = true
    const py = at(J.pelvis, 1)
    const lean = atan2(at(J.chest, 2) - oz, at(J.chest, 1) - py)
    const tr = sim.trunk
    const sit = s.sit ?? 0
    // on the feet: the contact solver is on, nobody sits, the step is not a jump of the root (a teleport)
    const standing = !!solve && sit < 0.05
    // how the local frame moved over the ground since the last frame (the route, a turn about the root, a push of the
    // crowd, the pelvis's sway): the ground's velocity under the simulation's frame (the pelvis's, without its sway)
    let vx = 0,
      vz = s.speed ?? 0,
      w = 0
    if (last && s.x != null && s.dt > 0) {
      const dx = s.x - last.x,
        dz = s.z - last.z
      const dh = atan2(sin(s.heading - last.h), cos(s.heading - last.h))
      const hm = last.h + dh / 2,
        ch = cos(hm),
        sh = sin(hm)
      vx = (ch * dx - sh * dz) / s.dt
      vz = (sh * dx + ch * dz) / s.dt
      w = dh / s.dt
      // a jump (more than 1 m or half a turn in a frame): no ground motion, the feet are set down again
      if (hypot(dx, dz) > 1 || abs(dh) > 1.5) (vx = 0), (vz = 0), (w = 0), (started = false)
    }
    if (last && s.dt > 0) {
      vx += (ox - last.ox) / s.dt
      vz += (oz - last.oz) / s.dt
    }
    last ??= { x: 0, z: 0, h: 0, ox: 0, oz: 0 }
    last.x = s.x ?? 0
    last.z = s.z ?? 0
    last.h = s.heading ?? 0
    last.ox = ox
    last.oz = oz
    // the anatomy's frame is the pelvis's (x, z of the sway taken out): the turn's axis is the root, at -sway
    input.speed = vz
    drift[0] = vx
    drift[1] = 0
    input.turn = w
    pivot[0] = -ox
    pivot[1] = -oz
    // the gait clock: the anatomy's legs in the planner's phase, its stride and stance share
    const sh = gaitShape(b, max(abs(s.speed ?? 0), 0.3))
    body.gait.stride = sh.Lc
    body.gait.duty = sh.beta
    // A push advances the feet through the planned short stride. The
    // route still sets stride length and the ground still sees real travel.
    const stepSpeed = abs(s.speed ?? 0) + (s.pushSpeed ?? 0)
    const walking = !(stepSpeed < 0.1 || (s.walk ?? 1) < 0.5)
    if (!walking) {
      // standing (or stopping: the planner sets both feet down): both legs in the middle of their stance, so each foot
      // on the ground carries its share (a leg left in its swing by a stopped clock carried nothing: the body fell 18 cm)
      for (const l of limbs) l.phase = 0.5 * sh.beta
    } else if (s.phase != null) {
      const p0 = s.phase - Math.floor(s.phase)
      for (const l of limbs) l.phase = (p0 + l.offset) % 1
    }
    // Keep the foot clear late in a short swing. A slow step leaves enough time for the knee to track the planner.
    const swingTime = sh.Lc * (1 - sh.beta) / max(stepSpeed, 0.1)
    const clearance = walking && standing ? clamp((0.32 - swingTime) / 0.06, 0, 1) * 0.06 * b.leg : 0
    // a fall (the trunk more than a tenth of the leg under the planner's height): the body is caught and set back on
    // the planner's pose (counted in falls). The stance contact is not yet sure for every body and gait
    if (standing && !fresh && py - tr.y > 0.1 * b.leg) {
      falls++
      started = false
      return update(pose, s)
    }
    if (standing && !fresh) {
      // the trunk is the simulation's: carried by the stance legs (height, pitch, roll); the planner's height and
      // lean are the stance controller's goals
      body.trunk.height = py
      // the planner's bob, fed forward to the legs' height control (anatomy.js vmc)
      const so = sim.solve
      const vy = (py - lastY) / s.dt
      so.heightA = (so.accFF ?? 0) * clamp((vy - lastVy) / s.dt, -15, 15)
      so.heightV = (so.velFF ?? 1) * vy
      lastVy = vy
      for (let i = 0; i < legs.length; i++) legs[i].support = i === 0 ? s.groundL ?? 0 : s.groundR ?? 0
      // the catch: past CATCH (a share of the leg) under the planner's height an outside spring takes part of the
      // weight (as the posture's torques hold pitch and roll), so a buckling stance leg is held up before it falls;
      // its share of the weight is counted (assist). Without it 13 of 28 walkers fell in 8 s
      const sag = py - tr.y - CATCH * b.leg
      const M = body.trunk.mass
      catchF[1] = sag > 0 ? min(M * G, M * CATCH_W * CATCH_W * sag - (tr.vy < 0 ? 2 * CATCH_W * M * tr.vy : 0)) : 0
      assist += (catchF[1] / (M * G)) * s.dt
      walked += s.dt
      input.force = catchF
    } else {
      // the trunk follows the planner (the root is kinematic): seated, before the first step, or with no contact
      tr.vy = fresh ? 0 : (py - tr.y) / s.dt
      tr.vp = fresh ? 0 : (lean - tr.pitch) / s.dt
      tr.y = py
      tr.pitch = lean
      tr.roll = tr.vr = 0
      body.trunk.height = py
      for (const l of legs) (l.support = -100), (l.contact = null)
      input.force = hold
    }
    if (!(standing && !fresh)) lastVy = 0
    lastY = py
    for (const l of limbs) if (l.fore) l.support = -100
    // Use the two axes from the planner in the trunk frame. The contact solver still owns the planted feet.
    const hx = (at(J.lHip, 0) - at(J.rHip, 0)) * 0.5, hz = (at(J.lHip, 2) - at(J.rHip, 2)) * 0.5
    const sx = (at(J.lShoulder, 0) - at(J.rShoulder, 0)) * 0.5, sz = (at(J.lShoulder, 2) - at(J.rShoulder, 2)) * 0.5
    for (let i = 0; i < 4; i++) {
      const l = limbs[i]
      l.attach[0] = l.side * (l.fore ? sx : hx)
      l.attach[2] = l.side * (l.fore ? sz : hz)
      const [iBase, , iEnd, iTip] = OUT[l.name]
      // a standing leg with no contact reaches REACH (of the leg) down: a foot left 7 mm over the ground by a rolled
      // pelvis never touched and carried nothing (in the walk the swing sets the foot down; reaching there made it slide)
      const down = standing && !walking && !l.fore && !l.contact && l.phase < sh.beta ? REACH * b.leg : 0
      const e = toTrunk(tr, at(iEnd, 0) - ox, at(iEnd, 1) - down, at(iEnd, 2) - oz, tmpP)
      if (l.fore && s.freeArms > 0) {
        // A free hand swings about the moving shoulder. Grips and other
        // external targets stay in the planner's frame.
        const base = toTrunk(tr, at(iBase, 0) - ox, at(iBase, 1), at(iBase, 2) - oz, tmpQ)
        for (let k=0; k<3; k++) e[k] += (l.attach[k] - base[k]) * s.freeArms
      }
      let end = null
      if (iTip >= 0) {
        // the foot's line (ankle to toe) as an angle in the limb's plane, less the toe's offset: the sole's segment
        const t = toTrunk(tr, at(iTip, 0) - ox, at(iTip, 1), at(iTip, 2) - oz, tmpQ)
        end = atan2(t[2] - e[2], -(t[1] - e[1])) - toe.offset
        if (clearance > 0 && l.phase > sh.beta) {
          const u = (l.phase - sh.beta) / (1 - sh.beta)
          // A shove speeds up the step clock. Preserve the time to lower
          // the extra lift, starting no earlier than full clearance at 65%.
          const descent = min(0.35, 0.15 * (1 + (s.pushSpeed ?? 0) / max(abs(s.speed ?? 0), 0.1)))
          e[1] += clearance * clamp((u - 0.4) / 0.25, 0, 1) * clamp((1 - u) / descent, 0, 1)
        }
        if (standing && walking && l.contact) {
          // In the loaded part of stance, ask for extension from the planned trunk height. Ramp in during
          // loading and out before the knee starts to fold for toe-off (gait.js bend). Keep the foot angle.
          const u = l.phase / sh.beta
          const load = clamp(u / 0.15, 0, 1) * clamp((0.7 - u) / 0.15, 0, 1)
          // When the trunk sags, extend a little further to recover the stance knee.
          // Limit the extra reach to half the sag that would start the outside catch.
          const recovery = clamp(py - tr.y, 0, 0.5 * CATCH * b.leg)
          e[1] += (tr.y - py - recovery) * load
        }
      }
      chainIK(l, e[0], e[1], e[2], end, l.fore ? 1 : -1, q)
      const n = names[i]
      angle[n[0]] = q[0]
      angle[n[1]] = q[1]
      angle[n[2]] = q[2]
      angle[n[3]] = q[3]
      if (fresh)
        for (let k = 0; k < 4; k++) {
          const j = k < 3 ? l.joints[k] : l.ab
          j.angle = q[k]
          j.rate = 0
        }
    }
    // the head: the look's pitch (a lean forward is taken back at the neck, so the eyes stay on the way), the yaw
    // within the joint's limit, narrower walking
    const lim = HEAD_YAW - (HEAD_YAW - HEAD_YAW_WALK) * clamp((s.speed ?? 0) / 0.8, 0, 1)
    const yaw = clamp(s.lookYaw ?? 0, -lim, lim)
    angle.neck = PI + clamp(s.lookPitch ?? 0, -0.6, 0.5) * 0.8 + lean * 0.8
    angle.yaw = yaw
    if (fresh) {
      sim.neck.angle = angle.neck
      sim.yaw.angle = yaw
    }
    // feed-forward (whole-body.js style, torques the muscles give): each joint takes the load it carried last substep
    // (gravity on the limb below it) and the joint's own viscosity at the rate its set point moves, so the servo only
    // corrects errors. Without the second a stance hip lagged 0.12 rad (the foot slid 10 cm). (A stance joint takes
    // none of it: anatomy.js gives it the stance controller's set point and its share of the weight.)
    const D = body.jointDamping
    const legRate = RATE_FF + clamp((s.speed ?? 0) / b.pace - 1, 0, 1 - RATE_FF)
    for (const j of sim.joints) {
      const a = angle[j.name]
      const rate = fresh || prev[j.name] == null ? 0 : (a - prev[j.name]) / s.dt
      const acc = fresh || prevRate[j.name] == null ? 0 : (rate - prevRate[j.name]) / s.dt
      prev[j.name] = a
      prevRate[j.name] = rate
      // (and the inertia at the set point's acceleration, at most 60 rad/s^2: a swing starts and stops on time)
      // A brisk swing has less time to reach the next foothold. Feed more of its target velocity to the servo.
      const ff = j.limb && !j.limb.fore ? legRate : RATE_FF
      torque[j.name] = fresh ? 0 : -(j.external ?? 0) + j.inertia * ((D + ff * SERVO[1]) * rate + clamp(acc, -60, 60))
    }
    input.look = yaw
    input.lean = lean
    sim.step(s.dt, input)
    // what the bones did, back into the pose (local frame: add the sway offset)
    const put = (j, p) => {
      pose[j * 3] = p[0] + ox
      pose[j * 3 + 1] = p[1]
      pose[j * 3 + 2] = p[2] + oz
    }
    tmpP[0] = 0
    tmpP[1] = 0
    tmpP[2] = 0
    put(J.pelvis, sim.trunkPoint(tmpP, tmpQ))
    tmpP[1] = torso
    put(J.chest, sim.trunkPoint(tmpP, tmpQ))
    tmpP[1] = torso + neckL
    put(J.neck, sim.trunkPoint(tmpP, tmpQ))
    put(J.head, sim.headFrame.origin)
    for (const l of limbs) {
      const o = OUT[l.name]
      for (let k = 0; k < 3; k++) put(o[k], sim.trunkPoint(l.points[k], tmpQ))
      if (o[3] < 0) continue
      // Bend the toes at the ball as the heel rises. The toe keeps its horizontal reach once flat.
      const tip = sim.segmentPoint(l.name, 2, 0, toeOff, tmpP)
      const g = (l.support > -50 ? l.support : 0) + 0.01
      if (tip[1] < g) {
        const ball = sim.segmentPoint(l.name, 2, 0, ballOff, tmpQ)
        const dx = tip[0] - ball[0], dz = tip[2] - ball[2], dy = max(0, ball[1] - g)
        const k = sqrt(max(0, toeLength ** 2 - dy ** 2)) / (hypot(dx, dz) || 1)
        tip[0] = ball[0] + k * dx
        tip[1] = g
        tip[2] = ball[2] + k * dz
      }
      put(o[3], tip)
    }
    return sim.yaw.angle
  }
  return {
    sim,
    body,
    update,
    drive,
    /** The share of the body's weight the catch carried, over the time on the feet (0: the legs carried all). */
    get assist() {
      return walked > 0 ? assist / walked : 0
    },
    /** How often the body fell and was set back on the planner's pose. */
    get falls() {
      return falls
    },
  }
}
