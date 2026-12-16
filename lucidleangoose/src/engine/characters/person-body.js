// The near people on the shared body engine: a person's anatomy (anatomy.js: bones in reduced coordinates, joints
// with the biped's limits, Hill muscles with activation dynamics and reflexes), built from biped.js BIPED and a
// person's gait.js bodyParams. The trunk is the kinematic root (it follows the planner's pelvis and lean); the limbs
// below it are simulated; no limb bears weight on the ground (not done: docs/people-body-20261216.md, section 5). Goals in, muscle activations out: the gait planner
// (gait.js poseInto) says where each foot is set down and lifted, where the hands go (swing, talk, browse, a crate)
// and where the head looks; this file turns those goals into joint set points by inverse kinematics within the
// joint limits (the anatomy.js layout: abduction at the root, a three-segment chain in its plane), the muscles
// track them (equilibrium-point reflexes plus a joint servo, whole-body.js style), and the pose drawn is what the
// bones did. The mind and the crowd decide; this moves the limbs. No DOM, no three.js.
// Record: docs/people-body-20261216.md; skill goose-crowds, "The near people on the body engine".
import { createAnatomy } from './anatomy.js'
import { BIPED, HEAD_YAW, HEAD_YAW_WALK } from './biped.js'
import { J } from './gait.js'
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
/** The sole's sink under full body weight (m): the contact's stiffness is W / SINK (the body's contact parameters;
 * unused while no limb touches the ground). */
const SINK = 0.012
/** The sole's sideways grip as a share of its vertical stiffness. */
const KT = 0.05
/** Joint viscosity (1/s, times the joint's inertia). */
const JOINT_DAMPING = 3

/**
 * The foot as the anatomy's third leg segment: a line from the ankle joint to the middle of the sole (half way to
 * the ball, where the ground's push on a flat foot acts: the anatomy has one contact point a limb, at its end). The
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
  return { length: hypot(mz, dy), rest, toe: { length: hypot(tz, dy), offset: atan2(tz, dy) - rest } }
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
export function bipedBody(b) {
  const spec = bipedSpec(b)
  const M = spec.mass,
    W = M * G
  // Crumble's constants by dynamic similarity, then the biped's own: a stiff postural reflex (the hip extensors
  // hold an upright trunk over two feet; a quadruped's level trunk needs little) and a stiffer sole
  const C = similar(spec)
  const t = spec.trunk
  const inertia = M * (0.08 * b.H * b.H)
  const limbs = LIMBS.map(([name, side, fore]) => {
    const L = fore ? spec.fore : spec.hind
    return {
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
  // arm muscles at the arm's strength (limbMuscles reads spec.muscle.force for the limb it builds)
  const armSpec = { ...spec, muscle: { ...spec.muscle, force: BIPED.muscle.arm } }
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
    contact: { k, c, kt: k * KT, ct: c * KT, mu: 1 },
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
 * lookYaw, lookPitch (rad), speed (m/s) }. It overwrites `pose` with what the bones did, and returns the head's yaw
 * against the body (rad, within the joint's limit).
 */
export function createPersonBody(b) {
  const body = bipedBody(b)
  const sim = createAnatomy(body)
  sim.softOn = 'gpu' // no soft layer (no shaped muscles, no fat): skip its step
  const limbs = body.limbs.map((l) => sim.limb(l.name))
  const names = limbs.map((l) => [l.name + '0', l.name + '1', l.name + '2', l.name + 'a'])
  const toe = footLine(b).toe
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
  // the trunk's weight is carried (the root is kinematic): no fall within a frame
  const hold = [0, body.trunk.mass * G, 0]
  let started = false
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
    // the trunk follows the planner (the root is kinematic, as the actor frame of every anatomy is): its height and
    // the lean of its chest, held level side to side. The limbs below it are the simulation's
    const py = at(J.pelvis, 1)
    const lean = atan2(at(J.chest, 2) - oz, at(J.chest, 1) - py)
    const tr = sim.trunk
    tr.vy = fresh ? 0 : (py - tr.y) / s.dt
    tr.vp = fresh ? 0 : (lean - tr.pitch) / s.dt
    tr.y = py
    tr.pitch = lean
    tr.roll = tr.vr = 0
    // no limb touches the ground in the simulation: the planner sets each planted foot down where it stays, and the
    // joints hold it there (a weight-bearing contact under an upright trunk sank 8 to 34 cm: docs/people-body-20261216.md)
    for (const l of limbs) l.support = -100
    // the limbs' set points by inverse kinematics, in the trunk's frame
    for (let i = 0; i < 4; i++) {
      const l = limbs[i]
      const [, , iEnd, iTip] = OUT[l.name]
      const e = toTrunk(tr, at(iEnd, 0) - ox, at(iEnd, 1), at(iEnd, 2) - oz, tmpP)
      let end = null
      if (iTip >= 0) {
        // the foot's line (ankle to toe) as an angle in the limb's plane, less the toe's offset: the sole's segment
        const t = toTrunk(tr, at(iTip, 0) - ox, at(iTip, 1), at(iTip, 2) - oz, tmpQ)
        end = atan2(t[2] - e[2], -(t[1] - e[1])) - toe.offset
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
    // corrects errors. Without the second a stance hip lagged 0.12 rad (the foot slid 10 cm)
    const D = body.jointDamping
    for (const j of sim.joints) {
      const a = angle[j.name]
      const rate = fresh || prev[j.name] == null ? 0 : (a - prev[j.name]) / s.dt
      const acc = fresh || prevRate[j.name] == null ? 0 : (rate - prevRate[j.name]) / s.dt
      prev[j.name] = a
      prevRate[j.name] = rate
      // (and the inertia at the set point's acceleration, at most 60 rad/s^2: a swing starts and stops on time)
      torque[j.name] = fresh ? 0 : -(j.external ?? 0) + j.inertia * (D * rate + clamp(acc, -60, 60))
    }
    sim.step(s.dt, { speed: 0, look: yaw, drive, lean, force: hold })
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
      // the toe on the rigid foot: the sole's segment turned on by the toe's offset (in the limb's plane)
      const a = l.points[2], m = l.points[3]
      const dy = m[1] - a[1], dz = m[2] - a[2], k = toe.length / (hypot(dy, dz) || 1)
      const c = cos(toe.offset), sn = sin(toe.offset)
      tmpP[0] = m[0]
      tmpP[1] = a[1] + k * (dy * c + dz * sn)
      tmpP[2] = a[2] + k * (dz * c - dy * sn)
      put(o[3], sim.trunkPoint(tmpP, tmpQ))
    }
    return sim.yaw.angle
  }
  return { sim, body, update, drive }
}
