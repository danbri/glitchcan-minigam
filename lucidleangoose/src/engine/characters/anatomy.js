// A layered, muscle-driven anatomy for field characters: bones in reduced
// coordinates (sagittal limb chains with joint limits, a head with pitch and yaw,
// a trunk with height, pitch and roll held up only by ground contacts), Hill-type
// muscles whose activations make every joint torque, a central pattern generator
// that commands the muscles, and a soft layer for muscle bellies hung on stiff
// tendons and soft fat that lags them: a model section (physics.soft,
// lucid/core/physics/soft-model.js) solved by SoftXpbd (xpbd.js) on the CPU or by
// the WebGPU solver (xpbd-gpu.js, through soft-runner.js); this file sets its
// kinematic points from the bones each frame. The output is a pose: points,
// axes and radii for the SDF primitives of the skin (a smooth union over muscle
// and fat). Metres, seconds, kilograms, newtons. Units of the actor's frame:
// +Y up, +Z forward. Docs: docs/crumble-c-anatomy-20261215.md; the skill
// lucid/skills/lucid-rigging-and-physics, section "Muscle-driven characters".
import { SoftXpbd } from './xpbd.js'
import { createHingeTendon, hingeAnchors, twoHingeTendon } from './hinge-tendon.js'
import { createSwingLimit, limitSwing } from './swing-limit.js'
import { compileSoft, TISSUES } from '../../../../lucid/core/physics/soft-model.js'

const { sin, cos, exp, max, min, hypot, PI, sqrt, abs, atan2 } = Math
const clamp01 = (x) => max(0, min(1, x))
const G = 9.81
// read-only vectors of the step (no array allocated per substep: docs/performance-audit-20261215.md)
const ZERO = Object.freeze([0, 0, 0])
const DOWN_G = Object.freeze([0, -G, 0])
const UNIT = Object.freeze([Object.freeze([1, 0, 0]), Object.freeze([0, 1, 0]), Object.freeze([0, 0, 1])])
const AXES = ['x', 'y', 'z']

/** Neutral foot at mid-stance, seen from touchdown. Integrate forward speed along the turning arc about the pivot. */
export function foothold(x, z, travel, angle, px, pz, out) {
  if (abs(angle) < 1e-6) {
    out[0] = x
    out[1] = z + travel
  } else {
    // Bound the forecast as speed approaches zero during a pivot.
    angle = max(-PI / 4, min(PI / 4, angle))
    const c = cos(angle), s = sin(angle), radius = travel / angle
    out[0] = px + c * (x - px) + s * (z - pz) + radius * (1 - c)
    out[1] = pz - s * (x - px) + c * (z - pz) + radius * s
  }
  return out
}

/** Materials: mass density (kg/m^3), natural frequency (Hz) of a particle on its link, damping ratio. */
export const MATERIALS = Object.freeze({
  bone: TISSUES.bone,
  muscle: TISSUES.muscle,
  tendon: TISSUES.tendon,
  fat: TISSUES.fat,
})

// Hill-type muscle: active force-length (Gaussian), force-velocity (hyperbola),
// passive parallel element. Normalised fibre length l, velocity v in units of
// vmax * optimal length (negative when shortening).
export const forceLength = (l) => exp(-(((l - 1) / 0.45) ** 2))
export const forceVelocity = (v) =>
  v <= 0 ? max(0, (1 + v) / (1 - v / 0.25)) : 1.8 - 0.8 / (1 + v / 0.18)
export const forcePassive = (l) => (l > 1 ? 3 * (l - 1) ** 2 : 0)
export function hill(a, l, v) {
  return a * forceLength(l) * forceVelocity(v) + forcePassive(l)
}

const rotX = (a, p, o) => {
  const c = cos(a), s = sin(a)
  o[0] = p[0]
  const y = p[1] * c - p[2] * s
  o[2] = p[1] * s + p[2] * c
  o[1] = y
  return o
}
const rotZ = (a, p, o) => {
  const c = cos(a), s = sin(a)
  const x = p[0] * c - p[1] * s
  o[1] = p[0] * s + p[1] * c
  o[0] = x
  o[2] = p[2]
  return o
}

/**
 * Build a simulation from a body description (see src/worlds/crumble-c-body.js).
 * body = { trunk:{ mass, inertia:[pitch, roll], height }, limbs:[...], head:{...},
 *          muscles:[...], fat:[...], gait:{ stride, duty, offsets } }
 * In a scene this is physics.anatomy. soft: the soft layer's model section (physics.soft); derived from the
 * body when not given (softLayer below).
 * groundPose: optional initial joint angles (radians) for a flat floor
 * and one support point per limb. Rest lengths and the gait stay the same.
 */
export function createAnatomy(body, { soft = null, groundPose = null } = {}) {
  // x, z: the trunk's horizontal place in the actor frame; it moves only in free mode (step's free: the ground
  // forces move the body, as on a perch), else it stays 0 and the route moves the actor (the treadmill)
  const trunk = { y: body.trunk.height, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, x: 0, z: 0, vx: 0, vz: 0 }
  const M = body.trunk.mass
  // Joints: limb chains plus the head's pitch and yaw. Each joint has an angle,
  // a rate, limits and an inertia (from the distal segments, updated each step).
  const joints = []
  // One layout for hinge, abduction and head joints. Allocate the drive and solver fields with the joint.
  // NaN denotes an absent numeric target. The motor reads the goals once per frame and reuses its scratch.
  function joint(name, rest, limits, limb, k, abduct = false, inertia = 1) {
    return {
      name, angle: rest, rate: 0, rest, lo: limits.lo, hi: limits.hi, inertia, torque: 0, limb, k, abduct, phi: 0,
      mass: NaN, length: NaN, splay: NaN, armature: limits.armature ?? 0,
      dA: NaN, dKp: NaN, dKd: 0, dT: 0, want: 0, cap: 0,
      stance: NaN, held: NaN, ff: 0, cpg: 0, ffCap: 0, ffCapN: 0, external: 0, contactDamping: 0,
    }
  }
  const limbs = body.limbs.map((spec) => {
    // support: the height of the hold under this limb's end (actor frame; 0: the ground the actor stands on)
    const limb = {
      ...spec, joints: [], phase: spec.phase, contact: null, end: [0, 0, 0], endV: [0, 0, 0], force: [0, 0, 0],
      points: [], support: 0, ab: null, plane: null, abc: 0, abs: 0, neutral: null,
      pen: 0, rolling: false, gamma: 0, share: 0, stanceOn: false, sliding: false, springY: 0, touchdowns: 0,
      cp: null, soleIdx: undefined, cj: null, cols: null, tcols: null, lever: null, uP: null, uR: null,
      sw: null, lam: null, target: null, Kfull: null, warmContact: null,
    }
    spec.segments.forEach((seg, k) => {
      const j = joint(spec.name + k, seg.rest, seg, limb, k)
      limb.joints.push(j)
      joints.push(j)
    })
    if (spec.swingLimit) limb.swingLimit = createSwingLimit(spec.swingLimit, limb.joints)
    for (let k = 0; k <= spec.segments.length; k++) limb.points.push([0, 0, 0])
    // abduction (spec.abduct { rest, lo, hi }, radians, + away from the midline): the limb's plane turns about the
    // trunk's forward axis at the root, so a hand can reach out to the side (a swat) and a foot can push sideways
    if (spec.abduct) {
      const a = spec.abduct
      limb.ab = joint(spec.name + 'a', a.rest ?? 0, a, limb, -1, true)
      limb.plane = limb.points.map(() => [0, 0, 0])
      joints.push(limb.ab)
    }
    return limb
  })
  const head = body.head
  const neck = joint('neck', head.pitch.rest, head.pitch, null, -1, false, head.mass * head.length ** 2)
  const yaw = joint('yaw', 0, head.yaw, null, -1, false, head.mass * head.radius ** 2 * 0.8)
  joints.push(neck, yaw)
  const jointByName = Object.fromEntries(joints.map((j) => [j.name, j]))

  // Muscle-tendon length is L0 at rest. Usually L = L0 - s r (theta - theta_rest).
  // An optional wrapRadius replaces that excursion and lever with a routed path.
  const muscles = body.muscles.map((m) => {
    const j = jointByName[m.joint]
    const L0 = m.fibre + m.slack
    return { ...m, j, L0, arm: m.sign * m.r, route: null, a: 0.05, u: 0, lnorm: m.fibre / m.optimal, lv: 0, force: 0, belly: -1, o: [0, 0, 0], i: [0, 0, 0], guide: [0, 0, 0], radius: m.radius, gain: m.gain ?? 1 }
  })
  const guided = muscles.filter(m => m.wrapRadius != null || m.twoHinge)
  // Calibrate at the authored rest pose, including after a live limb resize.
  // Restrict this drive to a single hinge and a single winding of the guide.
  function fitGuide(m) {
    const j = m.j, limb = j.limb
    if (!limb || j.abduct || j.k < 1) throw Error('A guide needs an internal hinge')
    const parent = limb.joints[j.k - 1], old = m.route
    if (old && old.a === parent.length && old.b === j.length && old.s === parent.splay && old.t === j.splay) return
    if (m.twoHinge) {
      const path = twoHingeTendon(limb, m)
      const p = path.solve(j.rest, parent.rest)
      m.arm = p.arm
      m.route = { path, rest:p.length, length:m.L0, angle:j.rest, rate:0, target:j.rest,
        proximal:parent, proximalArm:p.proximalArm, proximalAngle:parent.rest, proximalRate:0,
        a:parent.length, b:j.length, s:parent.splay, t:j.splay }
      return
    }
    const path = createHingeTendon({ ...hingeAnchors(limb, m), radius: m.wrapRadius })
    path.solve(j.lo)
    path.solve(j.hi)
    const rest = path.solve(j.rest)
    m.arm = rest.arm
    m.route = { path, rest: rest.length, length: m.L0, angle: j.rest, rate: 0, target: j.rest,
      a: parent.length, b: j.length, s: parent.splay, t: j.splay }
  }
  // CPG: one phase oscillator per limb, coupled to keep the walk's offsets.
  const gait = body.gait
  if (gait.slowLift != null && !(gait.slowLift > 0 && Number.isFinite(gait.slowLift)))
    throw new RangeError('Expected a positive swing taper speed in metres per second')
  let level = 0 // walking amplitude 0..1, follows speed

  // Bone frames: the trunk, each limb segment, the head. Points in a frame are
  // turned into the actor frame by frames[name](local, out).
  const tmp = [0, 0, 0], tmp2 = [0, 0, 0]
  function trunkToActor(p, o) {
    rotX(trunk.pitch, p, o)
    rotZ(trunk.roll, o, o)
    o[0] += trunk.x
    o[1] += trunk.y
    o[2] += trunk.z
    return o
  }
  function trunkDir(p, o) {
    rotX(trunk.pitch, p, o)
    return rotZ(trunk.roll, o, o)
  }
  // The segment records differ by species and joint. Read the dimensions
  // once per frame so the inner loops use the same layout for every limb.
  // A change to a segment takes effect at the start of the next step.
  function readSegments() {
    for (const limb of limbs) {
      for (let k = 0; k < limb.segments.length; k++) {
        const seg = limb.segments[k], j = limb.joints[k]
        j.mass = seg.mass
        j.length = seg.length
        j.splay = seg.splay ?? 0
      }
    }
    for (let n = 0; n < guided.length; n++) fitGuide(guided[n])
  }
  // Limb kinematics in the trunk frame: segment k points along
  // (0, -cos phi, sin phi), phi = sum of the joint angles up to k.
  function limbForward(limb) {
    let phi = 0
    // with abduction the chain is laid out in its own plane (limb.plane) and turned about the root (limb.points)
    const pts = limb.plane ?? limb.points
    const p = pts[0]
    p[0] = limb.attach[0]
    p[1] = limb.attach[1]
    p[2] = limb.attach[2]
    for (let k = 0; k < limb.segments.length; k++) {
      const seg = limb.joints[k]
      phi += seg.angle
      const a = pts[k], b = pts[k + 1]
      const splay = seg.splay
      b[0] = a[0] + splay * seg.length
      b[1] = a[1] - cos(phi) * seg.length
      b[2] = a[2] + sin(phi) * seg.length
      seg.phi = phi
    }
    if (limb.ab) {
      const th = limb.side * limb.ab.angle
      limb.abc = cos(th)
      limb.abs = sin(th)
      for (let k = 0; k < pts.length; k++) abTurn(limb, pts[k], limb.points[k])
    }
  }
  // a plane point turned by the abduction about the trunk's forward axis through the limb's root
  function abTurn(limb, p, o) {
    const r = limb.attach
    const x = p[0] - r[0],
      y = p[1] - r[1]
    o[0] = r[0] + x * limb.abc - y * limb.abs
    o[1] = r[1] + x * limb.abs + y * limb.abc
    o[2] = p[2]
    return o
  }
  // A frame on a limb segment: origin at its start, y along it (towards the
  // start), z forward in the sagittal plane, x lateral.
  function segmentPoint(limb, k, t, off, o) {
    const pts = limb.plane ?? limb.points
    const a = pts[k], b = pts[k + 1]
    const phi = limb.joints[k].phi
    // perpendicular to the segment, forward side: (0, sin phi, cos phi)
    tmp[0] = a[0] + (b[0] - a[0]) * t + off[0] * limb.side
    tmp[1] = a[1] + (b[1] - a[1]) * t + sin(phi) * off[2]
    tmp[2] = a[2] + (b[2] - a[2]) * t + cos(phi) * off[2]
    // off[1] moves along the segment towards its start
    const len = hypot(b[1] - a[1], b[2] - a[2]) || 1
    tmp[1] += ((a[1] - b[1]) / len) * off[1]
    tmp[2] += ((a[2] - b[2]) / len) * off[1]
    if (limb.ab) abTurn(limb, tmp, tmp)
    return trunkToActor(tmp, o)
  }
  const headFrame = { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
  const headR = [0, 0, 0]
  function headForward() {
    // The neck pivots at head.base (trunk frame); the head's centre lies
    // head.length along the neck direction; yaw turns it about the neck axis.
    const phi = neck.angle
    const nb = head.base
    tmp[0] = nb[0]
    tmp[1] = nb[1] + -cos(phi) * head.length
    tmp[2] = nb[2] + sin(phi) * head.length
    trunkToActor(tmp, headFrame.origin)
    // head axes: yaw about the neck's up, then the pitch beyond rest (nose up for a larger angle)
    const pitch = phi - head.pitch.rest
    for (let i = 0; i < 3; i++) {
      const v = UNIT[i]
      const c = cos(yaw.angle), s = sin(yaw.angle)
      const r = headR
      r[0] = v[0] * c + v[2] * s
      r[1] = v[1]
      r[2] = -v[0] * s + v[2] * c
      rotX(-pitch, r, r)
      trunkDir(r, headFrame[AXES[i]])
    }
  }
  function headPoint(local, o) {
    const f = headFrame
    for (let c = 0; c < 3; c++) o[c] = f.origin[c] + f.x[c] * local[0] + f.y[c] * local[1] + f.z[c] * local[2]
    return o
  }
  function trunkPoint(local, o) {
    return trunkToActor(local, o)
  }
  // Resolve an attachment {frame:'trunk'|'head'|limbName, seg, t, off} to actor space.
  const limbByName = Object.fromEntries(limbs.map((l) => [l.name, l]))
  function attachPoint(at, o) {
    if (at.frame === 'trunk') return trunkPoint(at.p, o)
    if (at.frame === 'head') return headPoint(at.p, o)
    return segmentPoint(limbByName[at.frame], at.seg, at.t, at.off ?? ZERO, o)
  }

  // The soft layer: muscle bellies on tendons and guide springs, fat on zero-length springs to their homes.
  function placeAll() {
    for (const l of limbs) limbForward(l)
    headForward()
  }
  readSegments()
  placeAll()
  const solePt = [0, 0, 0]
  // Record neutral footholds before changing the starting pose. The swing
  // planner still uses the authored rest angles, even after a posed start.
  function padPoint(l) {
    return l.sole?.length === 1 ? solePoint(l, 0, [0, 0, 0]) : [...l.points[l.segments.length]]
  }
  if (body.contact.solve) for (const l of limbs) l.neutral = padPoint(l)
  if (groundPose) {
    if (!body.contact.solve || limbs.some(l => l.sole?.length > 1)) throw new RangeError('Ground pose needs a single solved pad per limb')
    for (const [name, angle] of Object.entries(groundPose)) {
      const j = jointByName[name]
      if (!Object.hasOwn(jointByName, name) || !Number.isFinite(angle) || angle < j.lo || angle > j.hi) {
        throw new RangeError('Invalid ground pose for ' + name)
      }
      j.angle = angle
    }
    placeAll()
  }
  for (const l of limbs) {
    // Seed the previous position and friction anchor from actual FK. The
    // solver alone decides the first normal impulse and whether a pad slips.
    trunkToActor(groundPose ? padPoint(l) : l.points[l.segments.length], l.end)
    if (groundPose && l.end[1] <= l.radius) l.contact = [l.end[0], l.end[2]]
  }
  for (const m of muscles) {
    if (!m.shape) continue
    attachPoint(m.origin, m.o)
    attachPoint(m.insertion, m.i)
  }
  const fat = body.fat.map((f) => {
    const at = [0, 0, 0]
    attachPoint(f.at, at)
    return { ...f, mass: MATERIALS.fat.density * (4 / 3) * PI * f.radii[0] * f.radii[1] * f.radii[2], home: at, p: [at[0], at[1], at[2]] }
  })
  const layer = soft ?? softLayer(body, muscles, fat)
  const model = compileSoft(layer, { tier: 'cpu' })
  const xp = new SoftXpbd(model)
  const ix = (id) => model.index.get(id)
  for (const m of muscles) {
    if (!m.shape) continue
    m.belly = ix(m.name)
    m.mass = 1 / model.pos[m.belly * 4 + 3]
    m.anchors = [ix(m.name + '.origin'), ix(m.name + '.insertion'), ix(m.name + '.guide')]
  }
  for (const f of fat) {
    f.particle = ix(f.name)
    f.anchor = ix(f.name + '.home')
  }
  // 'cpu': the soft layer steps here; 'gpu': soft-runner.js steps it on the GPU from xp's host poses.
  let softOn = 'cpu'

  function muscleGeometry(m) {
    attachPoint(m.origin, m.o)
    attachPoint(m.insertion, m.i)
    const L = hypot(m.i[0] - m.o[0], m.i[1] - m.o[1], m.i[2] - m.o[2])
    m.span = L
    // Volume is kept: a shorter fibre is thicker; activation stiffens and rounds it.
    const fibre = max(0.3 * m.fibre, m.fibre * (m.lnorm ?? 1))
    // (capped at 1.35 times the rest radius so a short belly never becomes a knob)
    m.thick = m.radius * min(1.35, sqrt(m.fibre / fibre) * (1 + 0.18 * m.a))
    // The guide sits on the outer side of the line, by a part of the thickness.
    const out = m.outward ? attachDir(m, tmp2) : ZERO
    const lift = 0.45 * (m.thick - m.radius) + (m.lift ?? 0)
    for (let c = 0; c < 3; c++) m.guide[c] = (m.o[c] + m.i[c]) / 2 + out[c] * lift
    xp.setPose(m.anchors[0], m.o[0], m.o[1], m.o[2])
    xp.setPose(m.anchors[1], m.i[0], m.i[1], m.i[2])
    xp.setPose(m.anchors[2], m.guide[0], m.guide[1], m.guide[2])
  }
  const dirP = [0, 0, 0]
  function attachDir(m, o) {
    const d = m.outward
    if (m.origin.frame === 'trunk' || m.origin.frame === 'head') {
      const p = dirP
      p[0] = d[0]
      p[1] = d[1]
      p[2] = d[2]
      if (m.origin.frame === 'head') {
        for (let c = 0; c < 3; c++) o[c] = headFrame.x[c] * d[0] + headFrame.y[c] * d[1] + headFrame.z[c] * d[2]
        return o
      }
      return trunkDir(p, o)
    }
    const limb = limbByName[m.insertion.frame === 'trunk' ? m.origin.frame : m.insertion.frame]
    const k = m.insertion.frame === 'trunk' ? m.origin.seg : m.insertion.seg
    const phi = limb.joints[k].phi
    const p = dirP
    p[0] = d[0] * limb.side
    p[1] = cos(phi) * d[1] + sin(phi) * d[2]
    p[2] = -sin(phi) * d[1] + cos(phi) * d[2]
    if (limb.ab) {
      const x = p[0]
      p[0] = x * limb.abc - p[1] * limb.abs
      p[1] = x * limb.abs + p[1] * limb.abc
    }
    return trunkDir(p, o)
  }

  // Joint dynamics with muscle torques, limits, damping, gravity and contacts.
  const endNew = [0, 0, 0],
    loadFs = [0, 0, 0],
    loadTmp = [0, 0, 0],
    loadFr = [0, 0, 0],
    loadG = [0, 0, 0]
  // The ground's velocity at an actor-frame point (x, z): the actor frame moves forward at `speed` (the treadmill),
  // besides at `drift` [vx, vz], and turns at `turn` rad/s about +Y through `pivot` [x, z] (step's options). A world
  // point then moves in the actor frame at (-vx - w (z - pz), -speed - vz + w (x - px)). An anchor that does not turn
  // with the frame slid 0.23 to 0.41 of the stride in a walk with a turn (docs/ground-contact-20261216.md, section 7).
  let gTurn = 0, gDx = 0, gDz = 0, gPx = 0, gPz = 0
  const gVel = [0, 0]
  function groundVel(x, z, speed, lateral = true) {
    // (a limb with no abduction joint cannot follow the turn's sideways part: its anchor takes only the part along
    // the body; else the contact asks the impossible and the foot skids and lands again, fox trot 0.23 -> 0.29)
    gVel[0] = -gDx - (lateral ? gTurn * (z - gPz) : 0)
    gVel[1] = -speed - gDz + gTurn * (x - gPx)
    return gVel
  }
  function limbStep(limb, h, speed) {
    limbForward(limb)
    const n = limb.segments.length
    // contact at the chain's end, in the actor frame
    const endR = limb.points[n]
    // limb.end, endV and force are written in place each substep (no arrays allocated per substep)
    trunkToActor(endR, endNew)
    const end = limb.end
    const v = (limb.endV ??= [0, 0, 0])
    for (let q = 0; q < 3; q++) {
      v[q] = (endNew[q] - end[q]) / h
      end[q] = endNew[q]
    }
    const F = (limb.force ??= [0, 0, 0])
    F[0] = F[1] = F[2] = 0
    const c = body.contact
    const ground = (limb.radius ?? 0.6) + limb.support
    const pen = ground - end[1]
    // A gripping hand or foot (contact.grip > 0: a climber on a branch) holds on through its stance: the contact
    // (and its anchor) stays while the end is within gripReach above the support. The hold carries no force of its
    // own: a pull, or a grip added to the friction limit, made the trunk dive (docs/slow-loris-20261215.md,
    // section 5). It lets go when the CPG starts the swing.
    const grip = c.grip ?? 0
    const holding = grip > 0 && !!limb.contact && limb.phase < gait.duty && pen > -(c.gripReach ?? 0)
    if (pen > 0 || holding) {
      if (!limb.contact) limb.contact = [end[0], end[2]]
      const gv = groundVel(limb.contact[0], limb.contact[1], speed)
      limb.contact[0] += gv[0] * h
      limb.contact[1] += gv[1] * h
      F[1] = max(0, c.k * pen - c.c * v[1])
      limb.springY = max(0, c.k * pen)
      let fz = -c.kt * (end[2] - limb.contact[1]) - c.ct * (v[2] - gv[1])
      let fx = -c.kt * (end[0] - limb.contact[0]) - c.ct * (v[0] - gv[0])
      const lim = c.mu * max(0, F[1]),
        mag = hypot(fx, fz)
      if (mag > lim) {
        // slide: move the anchor so that the spring holds the friction limit
        const s = lim / mag
        fx *= s
        fz *= s
        limb.contact[0] = end[0] + fx / c.kt
        limb.contact[1] = end[2] + fz / c.kt
      }
      F[0] = fx
      F[2] = fz
    } else limb.contact = null
    // The limb takes the contact's spring part explicitly and its damping
    // implicitly (jointIntegrate), since c times the lever squared over a hand's
    // inertia is far above 1/h. The trunk takes the whole force.
    const touching = pen > 0 || holding
    const Fs = loadFs
    if (touching) {
      Fs[0] = -c.kt * (end[0] - limb.contact[0])
      Fs[1] = limb.springY
      Fs[2] = -c.kt * (end[2] - limb.contact[1])
    } else Fs[0] = Fs[1] = Fs[2] = 0
    if (touching) {
      const lim = c.mu * max(0, Fs[1]), mag = hypot(Fs[0], Fs[2])
      if (mag > lim) { Fs[0] *= lim / mag; Fs[2] *= lim / mag }
    }
    const Fr = rotX(-trunk.pitch, rotZ(-trunk.roll, Fs, loadTmp), loadFr)
    const g = rotX(-trunk.pitch, rotZ(-trunk.roll, DOWN_G, loadTmp), loadG)
    if (limb.ab) {
      abductedLoads(limb, n, endR, Fr, g, touching ? c.c : 0)
      return
    }
    for (let k = 0; k < n; k++) {
      const j = limb.joints[k]
      const J = limb.points[k]
      let I = 0,
        Q = 0
      for (let s = k; s < n; s++) {
        const a = limb.points[s], b = limb.points[s + 1]
        const cy = (a[1] + b[1]) / 2 - J[1],
          cz = (a[2] + b[2]) / 2 - J[2]
        const m = limb.joints[s].mass
        I += m * (cy * cy + cz * cz) + (m * limb.joints[s].length ** 2) / 12
        Q += m * (g[1] * cz - g[2] * cy)
      }
      const ey = endR[1] - J[1],
        ez = endR[2] - J[2]
      Q += Fr[1] * ez - Fr[2] * ey
      // armature (kg m^2, body.armature): a small added inertia that keeps the fast modes of a small animal's
      // distal joints inside the substep's stable range. A segment can add its own at its proximal hinge.
      j.inertia = I + (body.armature ?? 0) + j.armature
      j.external = Q
      j.contactDamping = touching ? c.c * (ey * ey + ez * ez) : 0
    }
    // the reaction on the trunk is limb.force at limb.end (actor frame)
  }
  // The loads on an abducted limb's joints (trunk frame): each hinge turns about its own axis, the plane's -x turned
  // by the abduction; the abduction joint about the trunk's forward axis (side z). Inertia about each axis from the
  // distal segments (point masses at their middles plus rods), gravity and the contact force at the end.
  const cross = (a, b, o) => {
    o[0] = a[1] * b[2] - a[2] * b[1]
    o[1] = a[2] * b[0] - a[0] * b[2]
    o[2] = a[0] * b[1] - a[1] * b[0]
    return o
  }
  const rc = [0, 0, 0], tq = [0, 0, 0], abAxis = [0, 0, 0], abSide = [0, 0, 0]
  function abductedLoads(limb, n, endR, Fr, g, cc) {
    abAxis[0] = -limb.abc
    abAxis[1] = -limb.abs
    abSide[2] = limb.side
    const nj = limb.joints.length
    for (let idx = 0; idx <= nj; idx++) {
      const j = idx < nj ? limb.joints[idx] : limb.ab
      const ax = idx < nj ? abAxis : abSide
      const J = j.abduct ? limb.attach : limb.points[j.k]
      const from = j.abduct ? 0 : j.k
      let I = 0,
        Q = 0
      for (let s = from; s < n; s++) {
        const a = limb.points[s], b = limb.points[s + 1]
        for (let q = 0; q < 3; q++) rc[q] = (a[q] + b[q]) / 2 - J[q]
        const m = limb.joints[s].mass
        const along = rc[0] * ax[0] + rc[1] * ax[1] + rc[2] * ax[2]
        I += m * (rc[0] ** 2 + rc[1] ** 2 + rc[2] ** 2 - along * along) + (m * limb.joints[s].length ** 2) / 12
        cross(rc, g, tq)
        Q += m * (tq[0] * ax[0] + tq[1] * ax[1] + tq[2] * ax[2])
      }
      for (let q = 0; q < 3; q++) rc[q] = endR[q] - J[q]
      cross(rc, Fr, tq)
      Q += tq[0] * ax[0] + tq[1] * ax[1] + tq[2] * ax[2]
      const along = rc[0] * ax[0] + rc[1] * ax[1] + rc[2] * ax[2]
      j.inertia = I + (body.armature ?? 0) + j.armature
      j.external = Q
      j.contactDamping = cc * (rc[0] ** 2 + rc[1] ** 2 + rc[2] ** 2 - along * along)
    }
  }
  function jointIntegrate(j, h) {
    let tq = j.torque + (j.external ?? 0)
    const lim = body.limits
    if (j.angle > j.hi) tq -= lim.k * j.inertia * (j.angle - j.hi) + lim.c * j.inertia * j.rate
    if (j.angle < j.lo) tq -= lim.k * j.inertia * (j.angle - j.lo) + lim.c * j.inertia * j.rate
    // implicit damping: joint viscosity and the contact's damper through the lever
    const D = body.jointDamping * j.inertia + (j.contactDamping ?? 0)
    j.rate = (j.rate + (tq / j.inertia) * h) / (1 + (D / j.inertia) * h)
    j.angle += j.rate * h
  }

  // ---- Stance contact as a constraint (body.contact.solve; docs/ground-contact-20261216.md) ----------------------
  // Opt-in. Each limb end that touches is a unilateral contact with a static friction cone, solved per substep at the
  // velocity level by projected Gauss-Seidel over the limbs (a limb: the normal row, then the two friction rows
  // clamped to the cone). The contact impulse acts on the limb's joints (their rates, through the chain's Jacobian
  // and each joint's inertia) and on the trunk (height, pitch and roll; also x and z in free mode), so the stance
  // legs carry the body through their joints and muscles.
  // A sticking end holds its anchor in the ground's frame (the anchor moves at -speed on the treadmill); past the
  // cone it slides and the anchor follows. No restitution: a landing end stops at the ground (speculative contact).
  const solveOpts = body.contact.solve
    ? (() => {
        const span = limbs.reduce((s, l) => s + l.segments.reduce((a, g) => a + g.length, 0), 0) / max(1, limbs.length)
        return { iterations: 6, beta: 0.2, slop: 0.002 * span, gap: 0.01 * span, ...(body.contact.solve === true ? {} : body.contact.solve) }
      })()
    : null
  const AXIS_HINGE = Object.freeze([-1, 0, 0])
  const stanceSpan = limbs.reduce((s, l) => s + l.segments.reduce((a, g) => a + g.length, 0), 0) / max(1, limbs.length)
  if (solveOpts) {
    solveOpts.reach ??= 0.06
    solveOpts.damping ??= 0.02
    solveOpts.stance ??= true
    solveOpts.clear ??= 0
    solveOpts.lead ??= 0.1
    solveOpts.swingClear ??= 0.12
    solveOpts.peak ??= 0.5
    solveOpts.lift ??= 0.25
    solveOpts.liftMin ??= 0.05
    solveOpts.liftMax ??= 0.25
    solveOpts.swingReach ??= 0.3
    solveOpts.retract ??= 0
  }
  const colTmp = [0, 0, 0], colAx = [0, 0, 0], rTmp = [0, 0, 0]
  // inertia, gravity torque and the actor-frame Jacobian column of each joint of a limb (contact forces excluded)
  function chainLoads(limb, n, endR, g, padHeight) {
    const list = (limb.cj ??= limb.ab ? [...limb.joints, limb.ab] : limb.joints)
    limb.cols ??= list.map(() => [0, 0, 0])
    if (limb.ab) {
      abAxis[0] = -limb.abc
      abAxis[1] = -limb.abs
      abAxis[2] = 0
      abSide[0] = abSide[1] = 0
      abSide[2] = limb.side
    }
    for (let idx = 0; idx < list.length; idx++) {
      const j = list[idx]
      const ax = j.abduct ? abSide : limb.ab ? abAxis : AXIS_HINGE
      const J = j.abduct ? limb.attach : limb.points[j.k]
      const from = j.abduct ? 0 : j.k
      let I = 0,
        Q = 0
      for (let s = from; s < n; s++) {
        const a = limb.points[s], b = limb.points[s + 1]
        for (let q = 0; q < 3; q++) rc[q] = (a[q] + b[q]) / 2 - J[q]
        const m = limb.joints[s].mass
        const along = rc[0] * ax[0] + rc[1] * ax[1] + rc[2] * ax[2]
        I += m * (rc[0] ** 2 + rc[1] ** 2 + rc[2] ** 2 - along * along) + (m * limb.joints[s].length ** 2) / 12
        cross(rc, g, tq)
        Q += m * (tq[0] * ax[0] + tq[1] * ax[1] + tq[2] * ax[2])
      }
      j.inertia = I + (body.armature ?? 0) + j.armature
      j.external = Q
      j.contactDamping = 0
      for (let q = 0; q < 3; q++) rTmp[q] = endR[q] - J[q]
      const tc = (limb.tcols ??= list.map(() => [0, 0, 0]))[idx]
      cross(ax, rTmp, tc)
      trunkDir(tc, limb.cols[idx])
      // Aim the limb at the pad centre, but solve friction at the skin.
      // The extra velocity column is axis × (0, -padHeight, 0).
      if (padHeight) {
        trunkDir(ax, colAx)
        limb.cols[idx][0] += padHeight * colAx[2]
        limb.cols[idx][2] -= padHeight * colAx[0]
      }
    }
  }
  // The stance controller of a limb that holds (contact and CPG stance, or a body that stands): the muscles' set points
  // come from the ground, not from the CPG's sweep. In the trunk's frame the end is asked to be where the ground point
  // under it would be if the trunk stood at its height and pitch (a virtual spring on the trunk, Pratt 2001, through
  // the reflexes' stiffness); the remaining freedom of the chain goes to the CPG's angles (damped least squares with
  // a null-space term); and a feed-forward torque -J^T f carries this limb's share of the weight (f up, M g over the
  // limbs that hold). Joint angles are never set: the muscles give the torque.
  const JJ = new Float64Array(9), JJi = new Float64Array(9), stDx = [0, 0, 0], stE = [0, 0, 0], stF = [0, 0, 0]
  function stanceTargets(limb, endR, share, lean) {
    const o = solveOpts, list = limb.cj, tc = limb.tcols, nj = list.length
    // where the end should be in the trunk frame: the ground point under it, seen from the trunk at (height, pitch)
    const ex = limb.end[0] - trunk.x, ey = limb.end[1] - (o.height ?? body.trunk.height), ez = limb.end[2] - trunk.z
    const pd = lean - (body.trunk.rear ?? 0) * alert
    const cp = cos(-pd), sp = sin(-pd)
    stDx[0] = ex - endR[0]
    stDx[1] = ey * cp - ez * sp - endR[1]
    stDx[2] = ey * sp + ez * cp - endR[2]
    if (level < 0.1 && o.hold !== false) {
      // standing: the trunk is also held over its feet: each end is asked back to its neutral place along and across
      // the body (a virtual spring on the trunk's horizontal place, through the legs; the ground holds the ends)
      stDx[0] = limb.neutral[0] - endR[0]
      stDx[2] = limb.neutral[2] - endR[2]
    }
    const cap = o.reach * stanceSpan, m = hypot(stDx[0], stDx[1], stDx[2])
    if (m > cap) for (let q = 0; q < 3; q++) stDx[q] *= cap / m
    if (o.vmc) stDx[0] = stDx[1] = stDx[2] = 0
    if (o.press != null) {
      // a holding end is never asked up off the ground: at most to `press` (of the limb's length) into it
      trunkDir(stDx, rTmp)
      const up = rTmp[1] + limb.end[1] - ((limb.radius ?? 0.6) + limb.support - o.press * stanceSpan)
      if (up > 0) {
        rTmp[1] -= up
        rotX(-trunk.pitch, rotZ(-trunk.roll, rTmp, colTmp), stDx)
      }
    }
    if (o.vertical) {
      // only the vertical part (actor frame): the ground, not the set point, decides where the end goes along it
      trunkDir(stDx, rTmp)
      rTmp[0] = rTmp[2] = 0
      rotX(-trunk.pitch, rotZ(-trunk.roll, rTmp, colTmp), stDx)
    }
    chainTargets(limb, share)
  }
  // set points that move the end by stDx (trunk frame) with the chain's other freedom toward the CPG's angles (damped
  // least squares: theta_t = theta_c' + J^T (J J^T + l^2)^-1 (dx - J (theta_c' - theta)), theta_c' = theta + w
  // (theta_c - theta)); and the feed-forward torque of a force `share` (N) up on the end
  function chainTargets(limb, share) {
    const o = solveOpts, list = limb.cj, tc = limb.tcols, nj = list.length
    for (let q = 0; q < 3; q++) stE[q] = stDx[q]
    for (let k = 0; k < nj; k++) {
      const j = list[k]
      // the goal angle: a whole-body controller's (drive.angle: the people's planner) or the CPG's
      const da = drive ? j.dA : NaN
      const c = da === da ? da : j.abduct ? j.rest : commandAngle(limb, j.k, limb.phase).target
      // the angle the joint will have when the muscles have answered (o.predict seconds of its rate ahead)
      const base = j.angle + (o.predict ?? 0) * j.rate
      const d = base - j.angle + (share > 0 || o.swingNull == null ? o.null ?? 1 : o.swingNull) * (c - base)
      j.cpg = j.angle + d
      for (let q = 0; q < 3; q++) stE[q] -= tc[k][q] * d
    }
    // J J^T + lambda^2 I (trunk frame), inverted
    JJ.fill(0)
    for (let k = 0; k < nj; k++) for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) JJ[p * 3 + q] += tc[k][p] * tc[k][q]
    const dmp = (o.damping * stanceSpan) ** 2
    JJ[0] += dmp
    JJ[4] += dmp
    JJ[8] += dmp
    invert3(JJ, JJi)
    for (let p = 0; p < 3; p++) stF[p] = JJi[p * 3] * stE[0] + JJi[p * 3 + 1] * stE[1] + JJi[p * 3 + 2] * stE[2]
    // the share of the weight, up in the actor frame, as a force on the end in the trunk frame
    const g = loadG
    for (let k = 0; k < nj; k++) {
      const j = list[k], c = tc[k]
      j.stance = j.cpg + c[0] * stF[0] + c[1] * stF[1] + c[2] * stF[2]
      j.ff = (share * (c[0] * g[0] + c[1] * g[1] + c[2] * g[2])) / G
    }
  }
  // A sole (limb.sole: points on the last segment, each { length, offset }: from the segment's root joint, at
  // `length` along the segment's direction turned by `offset` in the limb's plane): the contact point is the lowest of
  // them (less its `prefer`), a heel, the middle and the ball for a person's foot, so the foot rolls from heel to
  // ball through its stance. A point holds
  // until another is lower by 0.3 % of the limb span; the anchor moves to the new point where it is (rolling, not
  // slip). Without a sole the contact is the segment's end.
  function solePoint(limb, i, o) {
    const n = limb.segments.length
    const pts = limb.plane ?? limb.points
    const a = pts[n - 1], s = limb.sole[i]
    const phi = limb.joints[n - 1].phi + s.offset
    solePt[0] = a[0]
    solePt[1] = a[1] - cos(phi) * s.length
    solePt[2] = a[2] + sin(phi) * s.length
    if (limb.ab) return abTurn(limb, solePt, o)
    o[0] = solePt[0]
    o[1] = solePt[1]
    o[2] = solePt[2]
    return o
  }
  const soleA = [0, 0, 0]
  function limbStepSolved(limb, h, speed) {
    limbForward(limb)
    const n = limb.segments.length
    let endR = limb.points[n]
    let rolled = false
    if (limb.sole) {
      // the lowest sole point (actor frame), kept while it is within the hysteresis of the lowest
      const cp = (limb.cp ??= [0, 0, 0])
      let previousY = Infinity // previous point evaluated at the current pose
      let best = limb.soleIdx ?? 0, bestY = Infinity, curY = Infinity
      for (let i = 0; i < limb.sole.length; i++) {
        solePoint(limb, i, rTmp)
        trunkToActor(rTmp, soleA)
        // (a point's `prefer` (m) counts it that much lower: a flat foot stands on its middle)
        const y = soleA[1] - (limb.sole[i].prefer ?? 0)
        if (i === (limb.soleIdx ?? 0)) (curY = y), (previousY = soleA[1])
        if (y < bestY) (bestY = y), (best = i)
      }
      if (best !== (limb.soleIdx ?? 0) && curY - bestY < 0.003 * stanceSpan) best = limb.soleIdx ?? 0
      rolled = limb.soleIdx != null && best !== limb.soleIdx
      limb.rolling = rolled && !!limb.contact && previousY < (limb.radius ?? 0.6) + limb.support
      limb.soleIdx = best
      solePoint(limb, best, cp)
      endR = cp
    }
    trunkToActor(endR, endNew)
    const end = limb.end
    const v = (limb.endV ??= [0, 0, 0])
    for (let q = 0; q < 3; q++) {
      if (!rolled) v[q] = (endNew[q] - end[q]) / h
      end[q] = endNew[q]
    }
    if (rolled && limb.contact) {
      limb.warmContact = null
      limb.contact[0] = end[0]
      limb.contact[1] = end[2]
    }
    const c = body.contact
    const ground = (limb.radius ?? 0.6) + limb.support
    const pen = ground - end[1]
    limb.pen = pen
    const grip = c.grip ?? 0
    const holding = grip > 0 && !!limb.contact && limb.phase < gait.duty && pen > -(c.gripReach ?? 0)
    // a candidate: touching, held, still within the gap of a kept contact, or about to land within this substep
    const padded = limb.padTravel > 0
    const cand = pen > 0 || holding || (!!limb.contact && pen > -solveOpts.gap) || (v[1] < 0 && pen > v[1] * h * 1.5)
    if (cand) {
      if (!limb.contact) {
        limb.contact = [end[0], end[2]]
        limb.touchdowns = (limb.touchdowns ?? 0) + 1
      } else if (limb.sliding || padded) {
        limb.contact[0] = end[0]
        limb.contact[1] = end[2]
      }
      // A round pad brings new skin into contact as it rolls. The friction
      // rows match its velocity to the ground without pinning the centre.
      if (!padded) {
        const gv = groundVel(limb.contact[0], limb.contact[1], speed, !!limb.ab)
        limb.contact[0] += gv[0] * h
        limb.contact[1] += gv[1] * h
      }
    } else limb.contact = null
    limb.sliding = false
    const g = rotX(-trunk.pitch, rotZ(-trunk.roll, DOWN_G, loadTmp), loadG)
    const padHeight = padded && cand ? max(0, min(limb.radius ?? 0.6, end[1] - limb.support)) : 0
    chainLoads(limb, n, endR, g, padHeight)
    // the trunk's lever to the end (actor frame) and the end's rates per unit pitch and roll rate
    const r = (limb.lever ??= [0, 0, 0])
    r[0] = end[0] - trunk.x
    r[1] = end[1] - trunk.y - padHeight
    r[2] = end[2] - trunk.z
    const u = (limb.uP ??= [0, 0, 0]), w = (limb.uR ??= [0, 0, 0])
    colAx[0] = cos(trunk.roll)
    colAx[1] = sin(trunk.roll)
    colAx[2] = 0
    cross(colAx, r, u)
    colAx[0] = 0
    colAx[1] = 0
    colAx[2] = 1
    cross(colAx, r, w)
  }
  const Kt = new Float64Array(9)
  function invert3(m, o) {
    const a = m[0], b = m[1], cc = m[2], d = m[3], e = m[4], f = m[5], gg = m[6], hh = m[7], i = m[8]
    const A = e * i - f * hh, B = -(d * i - f * gg), C = d * hh - e * gg
    const det = a * A + b * B + cc * C
    const k = abs(det) > 1e-30 ? 1 / det : 0
    o[0] = A * k
    o[1] = -(b * i - cc * hh) * k
    o[2] = (b * f - cc * e) * k
    o[3] = B * k
    o[4] = (a * i - cc * gg) * k
    o[5] = -(a * f - cc * d) * k
    o[6] = C * k
    o[7] = -(a * hh - b * gg) * k
    o[8] = (a * e - b * d) * k
    return o
  }
  const vEnd = [0, 0, 0], dv = [0, 0, 0], dl = [0, 0, 0], lamNew = [0, 0, 0]
  function endVelocity(limb, free, o) {
    const u = limb.uP, w = limb.uR
    o[0] = u[0] * trunk.vp + w[0] * trunk.vr + (free ? trunk.vx : 0)
    o[1] = u[1] * trunk.vp + w[1] * trunk.vr + trunk.vy
    o[2] = u[2] * trunk.vp + w[2] * trunk.vr + (free ? trunk.vz : 0)
    const list = limb.cj
    for (let k = 0; k < list.length; k++) {
      const cl = limb.cols[k], rt = list[k].rate
      o[0] += cl[0] * rt
      o[1] += cl[1] * rt
      o[2] += cl[2] * rt
    }
    return o
  }
  // Bench hook. Pad speed relative to the solver's moving surface,
  // immediately before and after the contact impulses, at the same pose.
  function observePads(speed, free, before) {
    for (const l of limbs) {
      if (!l.contact) continue
      endVelocity(l, free, vEnd)
      const gv = groundVel(l.end[0], l.end[2], speed, !!l.ab)
      solveOpts.onPadVelocity(l, before, vEnd[0] - gv[0], vEnd[1], vEnd[2] - gv[1])
    }
  }
  function applyImpulse(limb, d, free) {
    const list = limb.cj
    for (let k = 0; k < list.length; k++) {
      const cl = limb.cols[k], j = list[k]
      j.rate += (cl[0] * d[0] + cl[1] * d[1] + cl[2] * d[2]) / j.inertia
    }
    trunk.vy += d[1] / M
    if (free) {
      trunk.vx += d[0] / M
      trunk.vz += d[2] / M
    }
    const u = limb.uP, w = limb.uR
    trunk.vp += (u[0] * d[0] + u[1] * d[1] + u[2] * d[2]) / body.trunk.inertia[0]
    trunk.vr += (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / body.trunk.inertia[1]
  }
  const solveStats = { contacts: 0, sliding: 0 }
  function addOuter(K, a, w) {
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) K[p * 3 + q] += a[p] * a[q] * w
  }
  function contactSolve(h, speed, free) {
    const o = solveOpts, c = body.contact
    const Ip = body.trunk.inertia[0], Ir = body.trunk.inertia[1]
    let nc = 0
    for (const l of limbs) {
      const F = (l.force ??= [0, 0, 0])
      if (!l.contact) {
        l.warmContact = null
        F[0] = F[1] = F[2] = 0
        continue
      }
      nc++
      const lam = (l.lam ??= [0, 0, 0])
      // A sustained grip can leave a small tangential velocity after
      // each cold solve. Seed the *accumulated* impulse and rates together.
      // Scale last step's force by this step's duration. The ordinary
      // normal and friction projections can remove the entire guess.
      if (o.warmStart && l.warmContact === l.contact) {
        for (let k = 0; k < 3; k++) lam[k] = F[k] * h
        applyImpulse(l, lam, free)
      } else lam[0] = lam[1] = lam[2] = 0
      // K = J M^-1 J^T over the chain's joints and the trunk
      Kt.fill(0)
      for (let k = 0; k < l.cj.length; k++) addOuter(Kt, l.cols[k], 1 / l.cj[k].inertia)
      addOuter(Kt, l.uP, 1 / Ip)
      addOuter(Kt, l.uR, 1 / Ir)
      Kt[4] += 1 / M
      if (free) {
        Kt[0] += 1 / M
        Kt[8] += 1 / M
      }
      const tg = (l.target ??= [0, 0, 0])
      const pen = l.pen
      // the normal row: the pad's own spring and damper (c.k, c.c) solved implicitly (a soft constraint: its
      // compliance gamma on the diagonal), or a hard one (o.soft false) with a Baumgarte push-out
      // A yielding pad or a sole with soft.approach stays compliant at first touch. While there is a gap
      // the target still permits closing it in this step, with no pull.
      if (o.soft !== false && (pen > 0 || l.padTravel > 0 || o.soft?.approach)) {
        const kk = c.k * (o.soft?.k ?? 1)
        let cd = c.c * (o.soft?.c ?? 1)
        // On transfer between compressed pads, use the incoming speed at
        // the new point. endV still describes the old one on this substep.
        // Use digressive damping above the speed at which viscous drag
        // equals the spring force for one pad radius of compression.
        if (l.rolling && pen > 0 && l.radius > 0) {
          endVelocity(l, free, vEnd)
          if (vEnd[1] < 0) cd = min(cd, kk * l.radius / -vEnd[1])
        }
        l.gamma = 1 / (h * (cd + h * kk))
        tg[1] = pen > 0 ? (kk * pen) / (cd + h * kk) : pen / h
      } else {
        l.gamma = 0
        tg[1] = pen > 0 ? (o.beta * max(0, pen - o.slop)) / h : pen / h
      }
      ;(l.Kfull ??= new Float64Array(9)).set(Kt)
      const gv = groundVel(l.end[0], l.end[2], speed, !!l.ab)
      tg[0] = gv[0] + (o.beta * (l.contact[0] - l.end[0])) / h
      tg[2] = gv[1] + (o.beta * (l.contact[1] - l.end[2])) / h
    }
    solveStats.contacts = nc
    if (!nc) return
    for (let it = 0; it < o.iterations; it++) {
      for (const l of limbs) {
        if (!l.contact) continue
        // the normal row first (scalar, lambda_n >= 0), then the two tangential rows inside the friction cone
        const tg = l.target, Kf = l.Kfull, lam = l.lam
        endVelocity(l, free, vEnd)
        const vn = vEnd[1]
        let ln = lam[1] + (tg[1] - vn - l.gamma * lam[1]) / (Kf[4] + l.gamma)
        if (!(ln > 0)) ln = 0
        dl[0] = dl[2] = 0
        dl[1] = ln - lam[1]
        if (dl[1]) applyImpulse(l, dl, free)
        lam[1] = ln
        endVelocity(l, free, vEnd)
        const ex = tg[0] - vEnd[0], ez = tg[2] - vEnd[2]
        const a = Kf[0], b = Kf[2], d = Kf[8], det = a * d - b * b
        let lx = lam[0], lz = lam[2]
        if (abs(det) > 1e-30) {
          lx += (d * ex - b * ez) / det
          lz += (a * ez - b * ex) / det
        }
        const lim = c.mu * ln, mag = hypot(lx, lz)
        l.sliding = false
        if (mag > lim) {
          const k = mag > 0 ? lim / mag : 0
          lx *= k
          lz *= k
          l.sliding = ln > 0
        }
        dl[0] = lx - lam[0]
        dl[1] = 0
        dl[2] = lz - lam[2]
        applyImpulse(l, dl, free)
        lam[0] = lx
        lam[2] = lz
        // Optional bench observer, after this limb's friction projection.
        // Pass the normal speed before and after the normal row. Read the
        // accumulated impulse from l.lam now, before the next iteration.
        o.onContactIteration?.(l, it, vn, vEnd[1])
      }
    }
    let sl = 0
    for (const l of limbs) {
      if (!l.contact) continue
      const F = l.force
      F[0] = l.lam[0] / h
      F[1] = l.lam[1] / h
      F[2] = l.lam[2] / h
      l.warmContact = o.warmStart && !l.sliding ? l.contact : null
      if (l.sliding) sl++
    }
    solveStats.sliding = sl
  }
  function jointRate(j, h) {
    let tq = j.torque + (j.external ?? 0)
    const lim = body.limits
    if (j.angle > j.hi) tq -= lim.k * j.inertia * (j.angle - j.hi) + lim.c * j.inertia * j.rate
    if (j.angle < j.lo) tq -= lim.k * j.inertia * (j.angle - j.lo) + lim.c * j.inertia * j.rate
    const D = body.jointDamping * j.inertia + (j.contactDamping ?? 0)
    j.rate = (j.rate + (tq / j.inertia) * h) / (1 + (D / j.inertia) * h)
  }

  // The motor command: CPG phase to threshold lengths (equilibrium-point
  // control) plus a feed-forward burst for the extensors in stance and the
  // flexors in swing. Joint angles are never set; they follow from the forces.
  // one result object, read at once by motor (no object per muscle and substep)
  const command = { target: 0, stance: false, lift: 0 }
  function commandAngle(limb, k, phase) {
    const seg = limb.segments[k]
    const D = gait.duty
    let s, stance
    if (phase < D) {
      s = phase / D
      stance = true
    } else {
      s = (phase - D) / (1 - D)
      stance = false
    }
    let sweep = stance ? 1 - 2 * s : -1 + 2 * (s * s * (3 - 2 * s))
    if (!stance && solveOpts?.retract) {
      // with the stance solved (body.contact.solve): the foot leaves the ground before it swings forward (the first
      // `clear` of the swing), goes past its foothold and comes back onto it at the ground's speed (swing-leg
      // retraction: the last `retract` of the swing), so it neither scuffs at lift-off nor skids at touchdown
      const c = solveOpts.clear, r = solveOpts.retract
      const over = (2 * (1 - D) * r) / D
      if (s < c) sweep = -1
      else if (s < 1 - r) {
        const u = (s - c) / (1 - r - c)
        sweep = -1 + (2 + over) * (u * u * (3 - 2 * u))
      } else sweep = 1 + (over * (1 - s)) / r
    }
    // gait.land (default 1): the share of the swing in which the foot is lifted and set down again, so a slow
    // climber's foot is back on the support before its stance begins
    const lift = stance ? 0 : sin(PI * min(1, s / (gait.land ?? 1)))
    // extend: a middle joint opens at both ends of the sweep, so the foot keeps to the support instead of rising
    // on the arc about the root (a small animal's contacts give only millimetres; Crumble has none)
    const target = seg.rest + level * (seg.sweep ?? 0) * sweep + level * (seg.lift ?? 0) * lift + level * (seg.extend ?? 0) * sweep * sweep
    command.target = target
    command.stance = stance
    command.lift = lift
    return command
  }
  let alert = 0,
    look = 0,
    breath = 0,
    t = 0,
    pose = null,
    poseWeight = 0,
    drive = null
  // Torque to activation (drive.torque): the muscles that turn the joint the asked way share the torque by what
  // each can give now (moment arm x peak force x force-length); a muscle never gives more than all of itself.
  // drive.pd { name: [kp, kd] } (1/s^2, 1/s): a fast move (a swat) adds a joint-space servo toward the target angle,
  // per substep, scaled by the joint's inertia, to the feed-forward torque: the muscles still give it
  function motor(h) {
    // Save the scalar force sample before integration. solve() returns shared scratch.
    for (let n = 0; n < guided.length; n++) {
      const m = guided[n], r = m.route, j = m.j
      const p = r.path.solve(j.angle, r.proximal?.angle)
      if (r.proximal) {
        r.proximalArm = p.proximalArm
        r.proximalAngle = r.proximal.angle
        r.proximalRate = r.proximal.rate
        // A stance command requests net torque. Account for the other
        // joint's tension from the preceding tick before recruiting its
        // own antagonists. The force step still applies both torques.
        if (solveOpts && Number.isFinite(r.proximal.stance)) r.proximal.ff -= p.proximalArm * m.force
      }
      r.angle = j.angle
      r.rate = j.rate
      r.length = m.L0 + (p.length - r.rest)
      m.arm = p.arm
    }
    if (solveOpts) {
      for (const j of joints) (j.ffCap = 0), (j.ffCapN = 0)
      for (const m of muscles) {
        const j = m.j
        if (!(j.stance === j.stance)) continue
        if (m.arm * j.ff > 0) j.ffCap += abs(m.arm) * m.fmax * max(0.05, forceLength(m.lnorm))
      }
    }
    if (drive) {
      for (const j of joints) {
        // a holding joint (the stance controller's set point) takes no torque or angle from the drive; with o.servo its
        // servo aims at the stance set point
        const st = solveOpts && j.stance === j.stance
        let w = st ? 0 : j.dT
        const kp = st && !solveOpts.servo ? NaN : j.dKp
        const a = st ? j.stance : j.dA
        if (kp === kp && a === a) w += j.inertia * (kp * (a - j.angle) - j.dKd * j.rate)
        j.want = w
        j.cap = 0
      }
      for (const m of muscles) {
        const want = m.j.want
        if (!want || m.arm * want <= 0) continue
        m.j.cap += abs(m.arm) * m.fmax * max(0.05, forceLength(m.lnorm))
      }
    }
    for (const m of muscles) {
      const j = m.j
      let target = j.rest,
        burst = 0
      if (solveOpts && j.stance === j.stance) {
        // a holding limb (the stance controller above): its set point and the feed-forward of its share of the weight
        target = j.stance
        if (m.arm * j.ff > 0) burst = abs(j.ff) / (j.ffCap || 1)
        // the challenge lifts a holding fore limb as it lifts a swinging one (below)
        const up = j.limb?.fore && !j.abduct ? j.limb.segments[j.k].raise : null
        if (up != null && alert > 0) {
          target += alert * (j.rest + up - target)
          burst *= 1 - alert
          if (m.sign > 0) burst += 0.35 * alert
        }
      } else if (j.abduct) {
        // an abduction joint has no gait of its own: it holds its rest unless driven
      } else if (j.limb) {
        const c = commandAngle(j.limb, j.k, j.limb.phase)
        target = c.target
        if (solveOpts?.blend && !c.stance && j.held === j.held) {
          // the swing starts from where the stance left the limb, not from the CPG's own end of the sweep
          const s = (j.limb.phase - gait.duty) / (1 - gait.duty) / solveOpts.blend
          if (s < 1) target = j.held + (target - j.held) * s * s * (3 - 2 * s)
        }
        if (m.sign * (j.limb.segments[j.k].push ?? 0) > 0 && c.stance) burst = 0.22 * level
        if (m.sign * (j.limb.segments[j.k].push ?? 0) < 0 && !c.stance) burst = 0.12 * level * c.lift
        // the challenge: the fore limbs fold up (flexors fire), then fall for the stomp
        const up = j.limb.fore ? j.limb.segments[j.k].raise : null
        if (up != null && alert > 0) {
          target += alert * (j.rest + up - target)
          if (m.sign > 0) burst += 0.35 * alert
          else burst *= 1 - alert
        }
      } else if (j === neck) {
        target = j.rest + 0.06 * level * sin(2 * PI * (limbs[0].phase * 2)) - 0.25 * alert + 0.02 * breath
      } else if (j === yaw) target = look
      // a held pose (step's pose: { joint name: angle }): the target moves to it by poseWeight; the swing and
      // stance bursts fade, so a frozen or grooming animal is held by its reflexes alone
      const held = pose?.[j.name]
      if (held != null && poseWeight > 0) {
        target += poseWeight * (held - target)
        burst *= 1 - poseWeight
      }
      // a whole-body controller (drive): the target angle of each driven joint (the reflexes' set point) and a
      // feed-forward torque turned into activations; joint angles are still never set, they follow from the forces
      if (drive) {
        const a = solveOpts && j.stance === j.stance ? NaN : j.dA
        if (a === a) {
          target = a
          burst = 0
        }
        const want = j.want
        if (want && m.arm * want > 0) burst += abs(want) / (j.cap || 1)
      }
      // Threshold length for this target angle (normalised to the optimal length).
      // Both drives use the last force sample for reflex feedback.
      if (m.route) m.route.target = target
      const wanted = m.route ? m.L0 + (m.route.path.targetLength(target, m.route.proximal?.rest) - m.route.rest) : m.L0 - m.arm * (target - j.rest)
      const lambda = (wanted - m.slack) / m.optimal
      const stretch = m.lnorm - lambda
      const st = solveOpts && j.stance === j.stance
      // m.gain (optional, default 1): this muscle's tone and reflexes in activation, so that a stronger muscle can keep
      // the stiffness its reflex loop was tuned with (its feed-forward still uses all of its strength)
      const g = m.gain
      m.u = clamp01(g * body.tone + burst + g * body.reflex * (st ? solveOpts.reflex ?? 1 : 1) * stretch + g * body.reflexRate * (st ? solveOpts.reflexRate ?? 1 : 1) * m.lv)
    }
  }
  function muscleForces(h) {
    for (const j of joints) j.torque = 0
    for (const m of muscles) {
      const j = m.j
      const L = m.route ? m.route.length : m.L0 - m.arm * (j.angle - j.rest)
      const lnorm = (L - m.slack) / m.optimal
      // Both joint velocities change the length of a two-joint muscle.
      const other = m.route?.proximal
      const rate = (-m.arm * j.rate - (other ? m.route.proximalArm * other.rate : 0)) / (m.vmax * m.optimal)
      m.lnorm = lnorm
      m.lv = rate
      // activation dynamics, faster to rise than to fall
      const tau = m.u > m.a ? body.activation : body.deactivation
      m.a += ((m.u - m.a) * h) / tau
      m.force = m.fmax * hill(m.a, lnorm, rate)
      j.torque += m.arm * m.force
      if (other) other.torque += m.route.proximalArm * m.force
    }
  }

  // one substep with the contacts solved as constraints (body.contact.solve): velocities from the forces, then the
  // contact impulses, then the positions (semi-implicit Euler)
  // The swing (o.swing, a walking body): the end follows a planned path in the actor frame from where it lifted to its
  // next foothold (half a stance ahead of its neutral place), with the ground's velocity at both ends (no scuff at
  // lift-off, no skid at touchdown: swing-leg retraction) and a lift of sin(pi u); the set points come from the same
  // least-squares step as the stance, `lead` of the swing ahead (the muscles lag their set points).
  const swTarget = [0, 0, 0]
  function swingTargets(limb, speed) {
    const o = solveOpts, D = gait.duty
    const sw = (limb.sw ??= { x: 0, z: 0, on: false })
    const u0 = clamp01((limb.phase - D) / (1 - D))
    const u = clamp01(u0 + o.lead * min(1, u0 / max(1e-6, o.lead)))
    const S = gait.stride * D
    const T = (1 - D) * gait.stride // ground travel over the swing (m), the end velocity in units of u
    const v0 = -T * Math.sign(speed || 0)
    const travel = (S / 2) * Math.sign(speed || 0)
    const angle = limb.ab && speed ? gTurn * travel / speed : 0
    foothold(trunk.x + limb.neutral[0], trunk.z + limb.neutral[2], travel, angle, gPx, gPz, swTarget)
    const z0 = sw.z, z1 = swTarget[1]
    // the first `swingClear` of the swing lifts the end straight up off the ground (it moves with the ground), then a
    // cubic Hermite to the foothold with the ground's velocity at both ends
    const c = o.swingClear
    let z
    if (u < c) z = z0 + v0 * u
    else {
      const w = (u - c) / (1 - c), w2 = w * w, w3 = w2 * w, m = v0 * (1 - c), p0 = z0 + v0 * c
      z = (2 * w3 - 3 * w2 + 1) * p0 + (w3 - 2 * w2 + w) * m + (-2 * w3 + 3 * w2) * z1 + (w3 - w2) * m
    }
    const u2 = u * u
    const x = sw.x + (swTarget[0] - sw.x) * (u2 * (3 - 2 * u))
    // Near rest a frozen phase can hold the pad aloft. Optionally
    // attenuate even the minimum lift below gait.slowLift (m/s).
    const H = max(o.liftMin * stanceSpan, min(o.liftMax * stanceSpan, o.lift * S)) *
      (gait.slowLift ? min(1, abs(speed) / gait.slowLift) : 1)
    // the lift: up to H by `peak` of the swing (sin), down again by its end (cos): early, so the end clears first
    const a = o.peak
    const y = (limb.radius ?? 0.6) + limb.support + H * (u < a ? sin((PI / 2) * (u / a)) : cos((PI / 2) * ((u - a) / (1 - a))))
    // actor frame to the trunk's (trunkToActor inverted)
    let ax = x - trunk.x, ay = y - trunk.y, az = z - trunk.z
    const cr = cos(-trunk.roll), sr = sin(-trunk.roll)
    const x1 = ax * cr - ay * sr, y1 = ax * sr + ay * cr
    const cp = cos(-trunk.pitch), sp = sin(-trunk.pitch)
    swTarget[0] = x1
    swTarget[1] = y1 * cp - az * sp
    swTarget[2] = y1 * sp + az * cp
    const endR = limb.sole?.length === 1 ? limb.cp : limb.points[limb.segments.length]
    for (let q = 0; q < 3; q++) stDx[q] = swTarget[q] - endR[q]
    const cap = o.swingReach * stanceSpan, m = hypot(stDx[0], stDx[1], stDx[2])
    if (m > cap) for (let q = 0; q < 3; q++) stDx[q] *= cap / m
    // Unload the extensors and flex the leg at lift-off. A negative load asks for an upward pull through the
    // same muscle moment arms. It applies no external force to the foot.
    const since = u0 * T / max(abs(speed), 0.01)
    const pulse = o.liftForce && o.liftTime && since < o.liftTime ? (1 - since / o.liftTime) * o.liftForce : 0
    chainTargets(limb, -pulse * M * G)
    if (limb.swingLimit) limitSwing(limb.swingLimit, limb.cj, limb.tcols, JJi)
  }
  // the share of the gait cycle in which at least one limb is in its stance (union of [offset, offset + duty) mod 1)
  const cover = new Uint8Array(100)
  function supportShare() {
    cover.fill(0)
    const D = gait.duty
    for (const l of limbs) {
      const a = Math.round((((l.offset ?? 0) % 1) + 1) % 1 * 100), n = Math.round(D * 100)
      for (let i = 0; i < n; i++) cover[(a + i) % 100] = 1
    }
    let c = 0
    for (let i = 0; i < 100; i++) c += cover[i]
    return max(0.2, c / 100)
  }
  let supportNow = 1
  function solvedSubstep(h, speed, free, force, lean) {
    let holding = 0
    for (const l of limbs) {
      limbStepSolved(l, h, speed)
      if (l.swingLimit) l.swingLimit.request = NaN
      // a touchdown late in the swing is taken: the limb holds from then on (it does not lift again before its stance)
      const late = l.phase >= gait.duty && (l.phase - gait.duty) / (1 - gait.duty) > (solveOpts.accept ?? 2)
      l.stanceOn = solveOpts.stance && !!l.contact && (l.phase < gait.duty || level < 0.1 || late)
      // the limb's share of the weight: equal when standing; in the gait it rises after touchdown and falls before
      // lift-off (o.profile), so a limb about to lift is not asked to push
      l.share = !l.stanceOn ? 0 : level < 0.1 || !solveOpts.profile || l.phase >= gait.duty ? 1 : max(0.05, sin((PI * l.phase) / gait.duty)) ** solveOpts.profile
      // A species can bias the motor to match an off-centre trunk.
      // Contact forces themselves are still solved at the pads.
      l.share *= l.supportWeight ?? 1
      holding += l.share
    }
    let W = max(0, M * G - (force ? force[1] : 0))
    // in a gait with flight phases the holding limbs carry the weight's impulse over the whole cycle: W over the share
    // of the cycle in which any limb holds (from the CPG's offsets and duty)
    if (level >= 0.1 && solveOpts.flight !== false) W /= supportNow
    // the legs' damper on the trunk's height (o.legDamping, 1/s): carried by the holding legs through their muscles,
    // not by the air (body.trunk.damping)
    if (solveOpts.legDamping && holding) W = max(0, W - solveOpts.legDamping * M * trunk.vy)
    if (solveOpts.vmc && holding) {
      // the virtual spring and damper on the trunk's height, carried by the holding legs (a push, never a pull)
      const w = solveOpts.omega ?? 2.5 * sqrt(G / stanceSpan)
      const h0 = solveOpts.height ?? body.trunk.height
      // (heightV, heightA: the height goal's rate and acceleration, a planner's bob, fed forward)
      const v0 = solveOpts.heightV ?? 0, a0 = solveOpts.heightA ?? 0
      W = max(0, W + M * a0 + M * w * w * (h0 - trunk.y) + 2 * (solveOpts.zeta ?? 1) * M * w * (v0 - trunk.vy))
    }
    for (const l of limbs) {
      if (l.stanceOn) {
        stanceTargets(l, l.cp ?? l.points[l.segments.length], (W * l.share) / holding, lean)
        for (const j of l.cj) j.held = j.stance
        l.sw = null
      } else if (solveOpts.swing && level >= 0.1 && l.phase >= gait.duty) {
        if (!l.sw) l.sw = { x: l.end[0], z: l.end[2] }
        swingTargets(l, speed)
      } else if (solveOpts.landing && level >= 0.1 && l.phase < gait.duty && W > 0) {
        // The gait clock reached stance before the foot did. Keep extending to the surface with the stance
        // controller. The limb contributes no weight share until it actually touches.
        stanceTargets(l, l.cp ?? l.points[l.segments.length], solveOpts.landing * M * G, lean)
      } else for (const j of l.cj) j.stance = NaN
      // a free limb's joints: extra viscosity (o.swingDamping times the joint damping), against the reflex loop's
      // ringing in the swing
      const sd = l.contact ? 0 : (solveOpts.swingDamping ?? 0) * body.jointDamping
      for (const j of l.cj) j.contactDamping = sd * j.inertia
    }
    let Fy = -M * G,
      Fx = 0,
      Fz = 0,
      Tp = 0,
      Tr = 0
    if (force) {
      Fx += force[0]
      Fy += force[1]
      Fz += force[2]
    }
    // Segment loads see the current pose after chainLoads has reset external
    // joint torques. Apply the same force once to translation and rotation.
    const loads = solveOpts.loads
    if (loads) for (let i = 0; i < loads.length; i++) {
      const load = loads[i]
      load.step(h, free)
      Fx += load.force[0]
      Fy += load.force[1]
      Fz += load.force[2]
      Tp += load.pitchTorque
      Tr += load.rollTorque
    }
    const xd = solveOpts.trunkDamping ?? 1
    Fy -= xd * body.trunk.damping * M * trunk.vy
    Tp -= xd * body.trunk.angularDamping * body.trunk.inertia[0] * trunk.vp
    Tr -= xd * body.trunk.angularDamping * body.trunk.inertia[1] * trunk.vr
    const rear = body.trunk.rear ?? 0
    Tp -= body.trunk.posture * (1 + 5 * alert) * body.trunk.inertia[0] * (trunk.pitch + rear * alert - lean)
    Tr -= (body.trunk.rollPosture ?? body.trunk.posture) * body.trunk.inertia[1] * trunk.roll
    if (free) {
      const dh = body.trunk.freeDamping ?? 0.3
      trunk.vx += ((Fx - dh * M * trunk.vx) / M) * h
      trunk.vz += ((Fz - dh * M * trunk.vz) / M) * h
    }
    trunk.vy += (Fy / M) * h
    trunk.vp += (Tp / body.trunk.inertia[0]) * h
    trunk.vr += (Tr / body.trunk.inertia[1]) * h
    headForward()
    neck.external = -head.mass * G * head.length * sin(neck.angle)
    motor(h)
    muscleForces(h)
    for (const j of joints) jointRate(j, h)
    if (solveOpts.onPadVelocity) observePads(speed, free, true)
    contactSolve(h, speed, free)
    if (solveOpts.onPadVelocity) observePads(speed, free, false)
    // Optional bench observer. Read the reactions and pose before integration.
    solveOpts.onContactStep?.(h)
    if (solveOpts.release && level >= 0.1)
      for (const l of limbs) {
        // load-dependent stance termination (Ekeberg and Pearson 2005): a limb late in its stance that the ground no
        // longer loads starts its swing now, instead of trailing as a free end dragged by the body
        if (l.stanceOn && l.phase < gait.duty && l.phase > solveOpts.release * gait.duty && !(l.lam[1] > 0)) l.phase = gait.duty
      }
    if (free) {
      trunk.x += trunk.vx * h
      trunk.z += trunk.vz * h
    }
    trunk.y += trunk.vy * h
    trunk.pitch += trunk.vp * h
    trunk.roll += trunk.vr * h
    for (const j of joints) j.angle += j.rate * h
  }

  let stats = { steps: 0, ms: 0 }
  const phases = new Float64Array(limbs.length)
  /**
   * One frame. speed (m/s along +Z: the ground moves under the feet), alert 0..1 (rear and raise the fore limbs),
   * look (head yaw target, rad), pose ({ joint name: target angle }, e.g. 'foreL0', 'neck', 'yaw') held with
   * poseWeight 0..1 (a freeze holds the angles it had; grooming lifts one hand to the face). lean (rad): the
   * pitch the postural reflex holds the trunk at (0 level; a person's forward lean, person-body.js). turn (rad/s
   * about +Y), drift ([vx, vz] m/s) and pivot ([x, z], the turn's axis): how the actor frame moves over the ground
   * besides `speed`, so a held foot stays on its world point while the frame turns or sways under it.
   */
  function step(dt, { speed = 0, alert: al = 0, look: lk = 0, pose: ps = null, poseWeight: pw = 0, drive: dr = null, free = false, force = null, lean = 0, turn = 0, drift = null, pivot = null } = {}) {
    if (!(dt > 0)) return
    if (dr)
      for (const j of joints) {
        const a = dr.angle?.[j.name], g = dr.pd?.[j.name]
        j.dA = a != null ? a : NaN
        j.dKp = g ? g[0] : NaN
        j.dKd = g ? g[1] : 0
        j.dT = dr.torque?.[j.name] ?? 0
      }
    gTurn = turn || 0
    gDx = drift ? drift[0] : 0
    gDz = drift ? drift[1] : 0
    gPx = pivot ? pivot[0] : 0
    gPz = pivot ? pivot[1] : 0
    const t0 = performance.now()
    readSegments()
    dt = min(dt, 0.1)
    const H = body.substeps
    const n = max(1, Math.ceil(dt / H))
    const h = dt / n
    for (let s = 0; s < n; s++) {
      t += h
      alert = al
      pose = ps
      poseWeight = pw
      drive = dr
      look += (lk - look) * min(1, h * 3)
      breath = sin(t * 1.3)
      const target = clamp01(abs(speed) / gait.walk)
      level += (target - level) * min(1, h * 1.2)
      // At a complete belt stop the oscillator no longer advances.
      // Drop its remaining lift command. Pad forces still move the joints.
      if (gait.plantOnStop && !speed && !gTurn && !gDx && !gDz) level = 0
      // CPG: frequency from the speed and the stride, Kuramoto coupling to the offsets.
      const f = (abs(speed) / gait.stride) * (level > 0.02 ? 1 : 0)
      for (let a = 0; a < limbs.length; a++) phases[a] = limbs[a].phase
      for (let a = 0; a < limbs.length; a++) {
        const l = limbs[a]
        let dphi = f
        for (let b = 0; b < limbs.length; b++) {
          if (a === b) continue
          const want = l.offset - limbs[b].offset
          dphi += (gait.coupling * sin(2 * PI * (phases[b] - phases[a] + want))) / (2 * PI)
        }
        l.phase = (((l.phase + dphi * h) % 1) + 1) % 1
      }
      if (solveOpts) {
        if (s === 0) supportNow = supportShare()
        solvedSubstep(h, speed, free, force, lean)
        stats.steps++
        continue
      }
      // Trunk: weight, contacts, damping. No other force holds it up.
      let Fy = -M * G,
        Tp = 0,
        Tr = 0
      let Fx = 0,
        Fz = 0
      for (const l of limbs) {
        limbStep(l, h, speed)
        const F = l.force,
          at = l.end
        const r0 = at[0] - trunk.x,
          r1 = at[1] - trunk.y,
          r2 = at[2] - trunk.z
        Fy += F[1]
        // The trunk moves forward on the route (kinematic), so the ground slides
        // under the feet as on a treadmill: only the vertical forces turn the trunk.
        Tp += -r2 * F[1]
        Tr += r0 * F[1]
        if (free) {
          // free: the ground's grip is the only thing that holds the body in place, and it turns it too
          Fx += F[0]
          Fz += F[2]
          Tp += r1 * F[2]
          Tr += -r1 * F[0]
        }
      }
      if (force) {
        // an outside force on the trunk's centre of mass (actor frame, N): wind, a blow
        Fx += force[0]
        Fy += force[1]
        Fz += force[2]
      }
      if (free) {
        // (a light damping only: the legs' contacts hold the body, not the air)
        const dh = body.trunk.freeDamping ?? 0.3
        trunk.vx += ((Fx - dh * M * trunk.vx) / M) * h
        trunk.vz += ((Fz - dh * M * trunk.vz) / M) * h
        trunk.x += trunk.vx * h
        trunk.z += trunk.vz * h
      }
      Fy -= body.trunk.damping * M * trunk.vy
      Tp -= body.trunk.angularDamping * body.trunk.inertia[0] * trunk.vp
      Tr -= body.trunk.angularDamping * body.trunk.inertia[1] * trunk.vr
      // a weak postural reflex of the back muscles toward a level trunk
      // in the challenge the back muscles rear the front up (pitch < 0 lifts the front)
      const rear = body.trunk.rear ?? 0
      Tp -= body.trunk.posture * (1 + 5 * alert) * body.trunk.inertia[0] * (trunk.pitch + rear * alert - lean)
      Tr -= (body.trunk.rollPosture ?? body.trunk.posture) * body.trunk.inertia[1] * trunk.roll
      trunk.vy += (Fy / M) * h
      trunk.vp += (Tp / body.trunk.inertia[0]) * h
      trunk.vr += (Tr / body.trunk.inertia[1]) * h
      trunk.y += trunk.vy * h
      trunk.pitch += trunk.vp * h
      trunk.roll += trunk.vr * h
      headForward()
      neck.external = -head.mass * G * head.length * sin(neck.angle)
      motor(h)
      muscleForces(h)
      for (const j of joints) jointIntegrate(j, h)
      stats.steps++
    }
    // The soft layers once per frame, with XPBD substeps.
    placeAll()
    for (const m of muscles) if (m.shape) muscleGeometry(m)
    for (const f of fat) {
      attachPoint(f.at, f.home)
      xp.setPose(f.anchor, f.home[0], f.home[1], f.home[2])
    }
    if (softOn === 'cpu') {
      xp.step(dt)
      for (const f of fat) xp.get(f.particle, f.p)
    } else for (const f of fat) for (let c = 0; c < 3; c++) f.p[c] = f.home[c]
    stats.ms = performance.now() - t0
  }
  function settle(seconds = 4) {
    for (let i = 0; i < seconds * 60; i++) step(1 / 60, { speed: 0 })
  }

  return {
    body,
    trunk,
    limbs,
    joints,
    muscles,
    fat,
    neck,
    yaw,
    headFrame,
    xp,
    model,
    layer,
    /** Where the soft layer is solved: 'cpu' (here) or 'gpu' (soft-runner.js; bellies and fat read as their guides). */
    get softOn() {
      return softOn
    },
    set softOn(v) {
      softOn = v
    },
    step,
    settle,
    // Refresh bone frames for separate, reduced controllers using this rig.
    // Does not step time, integrate muscles or certify a balanced pose.
    updateBoneFrames: placeAll,
    get level() {
      return level
    },
    get time() {
      return t
    },
    stats,
    /** The stance solver's options as used (body.contact.solve with its defaults; null on springs): a driver may change
     * height, heightV, heightA between frames. */
    get solve() {
      return solveOpts
    },
    /** The stance solver's last substep (body.contact.solve): { contacts, sliding }; null when the contacts are springs. */
    get contactStats() {
      return solveOpts ? solveStats : null
    },
    trunkPoint: (p, o = [0, 0, 0]) => trunkPoint(p, o),
    trunkDir: (p, o = [0, 0, 0]) => trunkDir(p, o),
    headPoint: (p, o = [0, 0, 0]) => headPoint(p, o),
    segmentPoint: (limb, k, t, off, o = [0, 0, 0]) => segmentPoint(limbByName[limb], k, t, off, o),
    limb: (name) => limbByName[name],
    /** Move each held contact's anchor (actor frame [x, z]) by fn(anchor) -> [x, z]: the actor frame moved or turned under a free body, the holds stay where they are in the world. */
    remapContacts(fn) {
      for (const l of limbs)
        if (l.contact) {
          l.warmContact = null
          const [x, z] = fn(l.contact[0], l.contact[1])
          l.contact[0] = x
          l.contact[1] = z
        }
    },
    belly: (m, o = [0, 0, 0]) => {
      if (softOn === 'cpu') return xp.get(m.belly, o)
      for (let c = 0; c < 3; c++) o[c] = m.guide[c]
      return o
    },
    inspect,
  }

  /**
   * A read-only snapshot for inspection (the anatomy debug panel): fresh arrays, actor frame, metres, newtons,
   * radians. Stable fields (docs/gpu-soft-physics-20261215.md, section 9):
   *   bones:   [{ id, kind:'bone', limb, a, b, joint }]
   *   joints:  [{ id, kind:'joint', socket:'hinge', centre, axis, angle, rate, rest, lo, hi, torque }]
   *   muscles: [{ id, kind:'muscle', joint, origin, insertion, belly, radius, activation, excitation, force,
   *              direction (unit: the pull on the insertion), length, rest, fibre (normalised), span, drawn }]
   *   Routed muscles also report the current guide path and the pre-integration force sample separately.
   *   The soft-layer lines below still attach to the belly, independent of the drive.
   *   tendons: [{ id, kind:'tendon', muscle, a, b }]   (drawn muscles: origin to belly, belly to insertion)
   *   fat:     [{ id, kind:'fat', home, position, radii, mass, lag }]
   *   soft:    'cpu' | 'gpu' (on the GPU the bellies and fat read as their guides and homes: no readback)
   */
  function inspect() {
    const lateral = trunkDir([1, 0, 0], [0, 0, 0])
    const copy = (p) => [p[0], p[1], p[2]]
    const bones = [],
      joints = []
    for (const limb of limbs)
      limb.joints.forEach((j, k) => {
        const a = trunkPoint(limb.points[k], [0, 0, 0]),
          b = trunkPoint(limb.points[k + 1], [0, 0, 0])
        bones.push({ id: j.name, kind: 'bone', limb: limb.name, a, b, joint: j.name })
        const axis = limb.ab ? trunkDir([limb.abc, limb.abs, 0], [0, 0, 0]) : lateral
        joints.push({ id: j.name, kind: 'joint', socket: 'hinge', centre: a, axis, angle: j.angle, rate: j.rate, rest: j.rest, lo: j.lo, hi: j.hi, torque: j.torque })
      })
    const head = (name, j, axis) => ({ id: name, kind: 'joint', socket: 'hinge', centre: copy(headFrame.origin), axis, angle: j.angle, rate: j.rate, rest: j.rest, lo: j.lo, hi: j.hi, torque: j.torque })
    joints.push(head('neck', neck, copy(headFrame.x)), head('yaw', yaw, copy(headFrame.y)))
    for (const limb of limbs)
      if (limb.ab) {
        const j = limb.ab
        joints.push({ id: j.name, kind: 'joint', socket: 'hinge', centre: trunkPoint(limb.attach, [0, 0, 0]), axis: trunkDir([0, 0, limb.side], [0, 0, 0]), angle: j.angle, rate: j.rate, rest: j.rest, lo: j.lo, hi: j.hi, torque: j.torque })
      }
    const tendons = []
    const out = muscles.map((m) => {
      const belly = m.shape ? (softOn === 'cpu' ? xp.get(m.belly, [0, 0, 0]) : copy(m.guide)) : null
      let toward = m.o, length = m.L0 - m.arm * (m.j.angle - m.j.rest), route
      if (m.route) {
        const { path, rest, angle, rate } = m.route
        const other = m.route.proximal
        const p = path.solve(m.j.angle, other?.angle)
        length = m.L0 + (p.length - rest)
        if (p.arc) {
          const limb = m.j.limb, off = path.point(p.exit, [0, 0, 0])
          // The guide uses physical lateral metres. segmentPoint mirrors an authored offset.
          off[0] *= limb.side
          toward = segmentPoint(limb, m.j.k - 1, 1, off, [0, 0, 0])
        }
        route = { arm: p.arm, arc: p.arc ?? 0, length: p.length, speed: -p.arm * m.j.rate - (other ? p.proximalArm * other.rate : 0),
          forceSample: { angle, rate, length: m.route.length, arm: m.arm, torque: m.arm * m.force } }
        if (other) {
          const { proximalAngle, proximalRate, proximalArm } = m.route
          route.proximal = { joint:other.name, arm:p.proximalArm }
          route.forceSample.proximal = { angle:proximalAngle, rate:proximalRate, arm:proximalArm, torque:proximalArm*m.force }
        }
      }
      const d = [toward[0] - m.i[0], toward[1] - m.i[1], toward[2] - m.i[2]]
      const l = hypot(d[0], d[1], d[2]) || 1
      if (belly)
        tendons.push(
          { id: m.name + '.origin', kind: 'tendon', muscle: m.name, a: copy(m.o), b: belly },
          { id: m.name + '.insertion', kind: 'tendon', muscle: m.name, a: belly, b: copy(m.i) },
        )
      return {
        id: m.name,
        kind: 'muscle',
        joint: m.joint,
        origin: m.shape ? copy(m.o) : null,
        insertion: m.shape ? copy(m.i) : null,
        belly,
        radius: m.thick ?? m.radius,
        activation: m.a,
        excitation: m.u,
        force: m.force,
        direction: m.shape ? [d[0] / l, d[1] / l, d[2] / l] : null,
        length,
        rest: m.L0,
        fibre: route ? (length - m.slack) / m.optimal : m.lnorm,
        ...(route && { route }),
        span: m.span ?? null,
        drawn: !!m.shape,
      }
    })
    const pads = fat.map((f) => {
      const position = softOn === 'cpu' ? copy(f.p) : copy(f.home)
      return { id: f.name, kind: 'fat', home: copy(f.home), position, radii: copy(f.radii), mass: f.mass, lag: hypot(position[0] - f.home[0], position[1] - f.home[1], position[2] - f.home[2]) }
    })
    return { time: t, soft: softOn, bones, joints, muscles: out, tendons, fat: pads }
  }
}

/**
 * The soft layer of a body as a model section (physics.soft): tissues, points, constraints and skin.
 * Per drawn muscle: kinematic origin, insertion and guide points, the belly (1060 kg/m^3 x pi r^2 x fibre x 2/3),
 * two tendons that each span half of the origin-insertion distance, a spring from the belly to its guide.
 * Per fat pad: the pad (920 kg/m^3 x its ellipsoid volume) on a zero-length spring to its home on the bone.
 * Kinematic points carry `from`: the bone attachment that places them (attachPoint above).
 */
export function softLayer(body, muscles, fat) {
  const r4 = (v) => v.map((x) => +x.toFixed(4))
  // Zero inverse mass pins a particle. Rounding kilograms to tenths
  // froze small animals' muscles and fat below 50 g.
  const kg = (mass) => mass < 0.1 ? +mass.toPrecision(6) : +mass.toFixed(1)
  const points = [],
    constraints = [],
    skin = []
  for (const m of muscles) {
    if (!m.shape) continue
    const mid = [0, 1, 2].map((c) => (m.o[c] + m.i[c]) / 2)
    const half = [m.name + '.origin', m.name + '.insertion', 0.5]
    points.push(
      { id: m.name + '.origin', at: r4(m.o), pose: true, from: m.origin },
      { id: m.name + '.insertion', at: r4(m.i), pose: true, from: m.insertion },
      { id: m.name + '.guide', at: r4(mid), pose: true, from: 'midpoint of the tendons, lifted out by the bulge' },
      { id: m.name, at: r4(mid), tissue: 'muscle', mass: kg(TISSUES.muscle.density * PI * m.radius ** 2 * m.fibre * (2 / 3)) },
    )
    constraints.push(
      { type: 'distance', a: m.name + '.origin', b: m.name, tissue: 'tendon', span: half },
      { type: 'distance', a: m.name, b: m.name + '.insertion', tissue: 'tendon', span: half },
      { type: 'spring', a: m.name, b: m.name + '.guide', tissue: 'muscle' },
    )
    skin.push({ shape: m.name, kind: 'point', point: m.name })
  }
  for (const f of fat) {
    points.push(
      { id: f.name + '.home', at: r4(f.home), pose: true, from: f.at },
      { id: f.name, at: r4(f.home), tissue: 'fat', mass: kg(f.mass) },
    )
    constraints.push({ type: 'spring', a: f.name, b: f.name + '.home', tissue: 'fat' })
    skin.push({ shape: f.name, kind: 'point', point: f.name })
  }
  // tissueRate: a small animal's tissues ring faster (body.tissueRate, by dynamic similarity; 1 for Crumble)
  const rate = body.tissueRate ?? 1
  const tissue = (t) => (rate === 1 || t.hz == null ? { ...t } : { ...t, hz: +(t.hz * rate).toFixed(4) })
  return {
    tissues: { muscle: tissue(TISSUES.muscle), tendon: tissue(TISSUES.tendon), fat: tissue(TISSUES.fat) },
    medium: { gravity: [0, -G, 0] },
    substeps: body.softSubsteps,
    points,
    constraints,
    skin,
  }
}

/** Euler angles (degrees, order YXZ as the field compiler reads them) that turn +Y onto `axis`, keeping `side` near +X. */
export function eulerFromAxes(axis, side) {
  // Build the orthonormal frame x, y, z with y = axis.
  const yl = hypot(axis[0], axis[1], axis[2]) || 1
  const y = [axis[0] / yl, axis[1] / yl, axis[2] / yl]
  let x = side ?? [1, 0, 0]
  const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]
  x = [x[0] - d * y[0], x[1] - d * y[1], x[2] - d * y[2]]
  let xl = hypot(x[0], x[1], x[2])
  if (xl < 1e-6) {
    x = abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]
    const e = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]
    x = [x[0] - e * y[0], x[1] - e * y[1], x[2] - e * y[2]]
    xl = hypot(x[0], x[1], x[2])
  }
  x = [x[0] / xl, x[1] / xl, x[2] / xl]
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  // R = [x y z] columns; YXZ Euler: R = Ry(a) Rx(b) Rz(c).
  // m12 = -sin(b) -> R[1][2] = z[1]
  const m12 = z[1]
  const b = Math.asin(max(-1, min(1, -m12)))
  let a, c
  if (abs(m12) < 0.9999999) {
    a = atan2(z[0], z[2])
    c = atan2(x[1], y[1])
  } else {
    a = atan2(-x[2], x[0])
    c = 0
  }
  const deg = 180 / PI
  return [b * deg, a * deg, c * deg]
}
