// The shared biped pose function: one procedural gait for every person in every world.
// Metres, seconds, radians. Local frame: +Z forward, +Y up, +X the character's left.
// The gait phase advances with distance walked, not with the clock, so a planted
// foot holds still on the ground at any speed (Drift's rule; drift-city skill,
// "Planted feet"). Per-character parameters (bodyParams) change stride, cadence,
// weight, posture, arm swing and bounce; state weights (walk, sit, talk, browse)
// blend continuously, so a change of state never pops.
// Design and limits: docs/characters-20261215.md, section 2.

export const JOINTS = [
  'pelvis', 'chest', 'neck', 'head',
  'lShoulder', 'lElbow', 'lWrist',
  'rShoulder', 'rElbow', 'rWrist',
  'lHip', 'lKnee', 'lAnkle', 'lToe',
  'rHip', 'rKnee', 'rAnkle', 'rToe',
]
export const J = Object.fromEntries(JOINTS.map((n, i) => [n, i]))
export const JOINT_COUNT = JOINTS.length
/** Bones drawn as segments: [from, to, radius as a fraction of body height]. */
export const BONES = [
  [J.pelvis, J.chest, 0.085], // torso
  [J.chest, J.neck, 0.03],
  [J.lShoulder, J.lElbow, 0.026], [J.lElbow, J.lWrist, 0.022],
  [J.rShoulder, J.rElbow, 0.026], [J.rElbow, J.rWrist, 0.022],
  [J.lHip, J.lKnee, 0.036], [J.lKnee, J.lAnkle, 0.028],
  [J.rHip, J.rKnee, 0.036], [J.rKnee, J.rAnkle, 0.028],
  [J.lAnkle, J.lToe, 0.022], [J.rAnkle, J.rToe, 0.022],
  [J.lShoulder, J.rShoulder, 0.03], // shoulder line
  [J.lHip, J.rHip, 0.045], // hips
]

const TAU = 2 * Math.PI
const { sin, cos, sqrt, min, max, abs, hypot } = Math
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const smooth = (u) => u * u * (3 - 2 * u)
const quintic = (u) => u * u * u * (10 + u * (-15 + 6 * u))
const mix = (a, b, t) => a + (b - a) * t

/** A small deterministic hash of integers to [0, 1). */
export function hash01(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * Body and gait parameters of one character, from a seed and an identity.
 * age: years; build: 0 slight .. 1 heavy; mood: -1 low .. 1 bright; hurry: 0..1.
 * Every field is plain data, so an author or an agent may override any of it.
 */
export function bodyParams(seed, { age = 35, build, mood = 0 } = {}) {
  const r = (k) => hash01(seed, k, 7001)
  const child = age < 14
  const elder = age > 64
  const H = child ? 1.05 + 0.03 * (age - 6) + 0.08 * r(1) : 1.52 + 0.36 * r(1) - (elder ? 0.04 : 0)
  const weight = build ?? clamp(0.15 + 0.7 * r(2) + (elder ? 0.1 : 0))
  const leg = 0.53 * H
  return {
    seed,
    age,
    H,
    weight,
    leg,
    thigh: 0.245 * H,
    shin: 0.246 * H,
    ankle: 0.039 * H,
    foot: 0.13 * H,
    hipW: (0.17 + 0.05 * weight) * H * 0.55,
    shoulderW: (0.24 + 0.03 * weight) * H,
    torso: 0.29 * H,
    neck: 0.06 * H,
    headR: 0.065 * H * (child ? 1.25 : 1),
    upperArm: 0.172 * H,
    foreArm: 0.157 * H,
    // gait character
    pace: (child ? 1.15 : elder ? 0.95 : 1.3) * (0.88 + 0.24 * r(3)) * (1 + 0.08 * mood), // preferred m/s
    stride: (elder ? 1.32 : 1.48) * (0.92 + 0.16 * r(4)), // cycle length at the preferred pace, in leg lengths
    stance: 0.6 + 0.03 * weight + (elder ? 0.03 : 0),
    lift: (child ? 0.13 : 0.1) * (0.8 + 0.4 * r(5)) * (elder ? 0.6 : 1),
    bounce: (child ? 0.035 : 0.018) * (0.7 + 0.6 * r(6)) * (1 + 0.5 * mood),
    sway: (0.012 + 0.03 * weight) * (0.7 + 0.6 * r(7)),
    armSwing: (0.28 + 0.3 * r(8)) * (elder ? 0.6 : 1) * (1 + 0.25 * mood),
    armOut: 0.08 + 0.1 * weight,
    posture: (elder ? 0.2 : 0.02) + 0.06 * r(9) - 0.05 * mood, // forward lean, rad
    headUp: 0.05 * mood - (elder ? 0.12 : 0),
    hipTwist: 0.06 + 0.06 * r(10),
    asym: (r(11) - 0.5) * 0.25, // a little of one arm more than the other
    phase0: r(12),
  }
}

/** The cycle length (m, one step of each foot) at speed v (m/s). */
export function cycleLength(b, v) {
  return b.stride * b.leg * clamp(0.6 + 0.4 * (v / b.pace), 0.55, 1.45)
}

function v3(out, i, x, y, z) {
  out[i * 3] = x
  out[i * 3 + 1] = y
  out[i * 3 + 2] = z
}

// Two-bone reach: the middle joint of a limb from its root (a) to its end (c), bending toward (dx, dy, dz).
function reach(out, ia, im, ic, la, lb, dx, dy, dz) {
  const ax = out[ia * 3], ay = out[ia * 3 + 1], az = out[ia * 3 + 2]
  let cx = out[ic * 3] - ax, cy = out[ic * 3 + 1] - ay, cz = out[ic * 3 + 2] - az
  let d = hypot(cx, cy, cz)
  const far = (la + lb) * 0.999
  if (d > far) {
    // pull the end in along the limb: the limb is straight, never stretched
    const k = far / d
    cx *= k; cy *= k; cz *= k
    v3(out, ic, ax + cx, ay + cy, az + cz)
    d = far
  }
  if (d < 1e-6) d = 1e-6
  const ux = cx / d, uy = cy / d, uz = cz / d
  const along = (la * la - lb * lb + d * d) / (2 * d)
  const h = sqrt(max(0, la * la - along * along))
  const dot = dx * ux + dy * uy + dz * uz
  let px = dx - ux * dot, py = dy - uy * dot, pz = dz - uz * dot
  const pl = hypot(px, py, pz) || 1
  px /= pl; py /= pl; pz /= pl
  v3(out, im, ax + ux * along + px * h, ay + uy * along + py * h, az + uz * along + pz * h)
}

/**
 * Write the pose into out (Float32Array of JOINT_COUNT * 3, local frame).
 * s: { phase (cycles, from distance), speed (m/s), walk, sit, talk, browse (0..1 weights),
 *      lookYaw, lookPitch (rad), lean (rad, sideways, into a turn), surge (rad, forward, from
 *      acceleration), stumble [x, z] (m, a push the body is recovering from), t (s, clock for breath
 *      and idle), gesture (0..1 envelope), nod (0..1), seat (m, seat height), groundL, groundR
 *      (m, ground under each foot relative to the root) }
 * The planted foot of the walk moves back at exactly the walking speed while walk = 1.
 */
export function poseInto(out, b, s) {
  const m = clamp(s.walk ?? 0)
  const sit = smooth(clamp(s.sit ?? 0))
  const talk = clamp(s.talk ?? 0)
  const browse = clamp(s.browse ?? 0)
  const t = s.t ?? 0
  const v = s.speed ?? 0
  const phase = s.phase ?? 0
  const Lc = cycleLength(b, max(v, 0.3))
  const beta = b.stance - 0.04 * clamp(v / b.pace - 1, -1, 1)
  const breath = sin(t * (1.6 + 0.4 * hash01(b.seed, 3)) + b.phase0 * TAU)
  // idle weight shift: slow, different for everybody
  const shift = (1 - m) * (1 - sit) * 0.03 * sin(t * 0.37 + b.phase0 * 9) * (0.6 + b.weight)
  const gL = s.groundL ?? 0, gR = s.groundR ?? 0
  const st = s.stumble ?? null
  const stx = st ? st[0] : 0, stz = st ? st[1] : 0

  // ---- feet (each leg a phase half a cycle apart) ----
  const feet = [0, 0, 0, 0, 0, 0] // lx ly lz rx ry rz
  const roll = [0, 0]
  let support = 0 // which side bears weight (-1 right .. 1 left), for the sway
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? 1 : -1
    let p = phase + (k === 0 ? 0 : 0.5)
    p -= Math.floor(p)
    let z, lift = 0
    if (p < beta) {
      const u = p / beta
      z = Lc * beta * (0.5 - u)
      roll[k] = mix(-0.25, 0.45, u * u) * m // heel strike to toe off
      support += side * sin(u * Math.PI)
    } else {
      const u = (p - beta) / (1 - beta)
      z = Lc * beta * (-0.5 + quintic(u))
      lift = 16 * u * u * (1 - u) * (1 - u) * b.lift * b.leg
      roll[k] = (0.45 - 0.7 * u) * m
    }
    const width = b.hipW * 0.5 + 0.02 * b.weight
    const ground = k === 0 ? gL : gR
    // sitting: feet forward of the seat, flat
    const fx = side * width
    const fz = mix(z * m + (k === 0 ? 0.03 : -0.03) * (1 - m), b.thigh * 0.85, sit)
    const fy = ground + lift * m * (1 - sit)
    feet[k * 3] = fx
    feet[k * 3 + 1] = fy
    feet[k * 3 + 2] = fz
  }

  // ---- pelvis ----
  const c2 = cos(TAU * 2 * (phase + 0.06)) // lowest at double support
  const hipH = b.thigh + b.shin + b.ankle
  const standY = hipH * (0.975 - 0.02 * b.weight) + Math.min(gL, gR)
  let walkY = standY - 0.025 * hipH * m * clamp(v / b.pace, 0.3, 1.6) - b.bounce * m * c2
  // a long stride needs a lower pelvis: the planted leg must reach both ends of the stance without stretching
  const half = 0.5 * Lc * beta * m + b.hipW * 0.5 * sin(b.hipTwist * m) + 0.25 * b.foot
  const legL = (b.thigh + b.shin) * 0.985
  const reachY = Math.min(gL, gR) + b.ankle + b.foot * 0.25 + sqrt(max(0, legL * legL - half * half))
  if (walkY > reachY) walkY = reachY - b.bounce * m * 0.5 * (1 + c2)
  const seatY = (s.seat ?? 0.46) + 0.04
  const py = mix(walkY + 0.006 * breath * (1 - m), seatY, sit)
  const px = b.sway * m * support + shift + stx
  const pz = mix(0, -0.1, sit) + stz
  v3(out, J.pelvis, px, py, pz)

  // ---- torso: posture, the lean of speed and acceleration, the twist against the legs ----
  const lean = b.posture + 0.05 * m * clamp(v / b.pace, 0, 1.6) + (s.surge ?? 0) + 0.12 * browse - 0.1 * sit + 0.04 * stz * 10
  const side = (s.lean ?? 0) + 0.25 * stx
  const twist = b.hipTwist * m * sin(TAU * phase)
  const tl = b.torso * (1 - 0.03 * sit)
  const cx = px + tl * sin(side) + 0.01 * m * support
  const cy = py + tl * cos(lean) * cos(side) + 0.004 * breath
  const cz = pz + tl * sin(lean)
  v3(out, J.chest, cx, cy, cz)
  const nk = b.neck
  const nx = cx + nk * sin(side), ny = cy + nk, nz = cz + nk * sin(lean) * 0.8
  v3(out, J.neck, nx, ny, nz)
  // head: look (yaw, pitch), a nod, posture
  const yaw = clamp(s.lookYaw ?? 0, -1.3, 1.3)
  const pitch = clamp((s.lookPitch ?? 0) + b.headUp - 0.25 * browse + 0.18 * (s.nod ?? 0) * sin(t * 9), -0.6, 0.5)
  const hr = b.headR * 1.25
  v3(out, J.head, nx + hr * sin(yaw) * cos(pitch) * 0.3, ny + hr * cos(pitch * 0.5), nz + hr * (0.25 * sin(lean) - 0.3 * sin(pitch)) + 0.02 * sin(yaw) * 0)

  // ---- shoulders and arms ----
  const shoulderTwist = -0.6 * twist
  for (let k = 0; k < 2; k++) {
    const sd = k === 0 ? 1 : -1
    const iS = k === 0 ? J.lShoulder : J.rShoulder
    const iE = k === 0 ? J.lElbow : J.rElbow
    const iW = k === 0 ? J.lWrist : J.rWrist
    const half = b.shoulderW * 0.5
    const sx = cx + sd * half * cos(shoulderTwist)
    const sy = cy - 0.02 * b.H + 0.01 * breath
    const sz = cz - sd * half * sin(shoulderTwist)
    v3(out, iS, sx, sy, sz)
    // swing opposite to the leg on the same side
    const legPhase = phase + (k === 0 ? 0 : 0.5)
    const amp = b.armSwing * (1 + sd * b.asym) * m * clamp(0.5 + 0.6 * (v / b.pace), 0.4, 1.5)
    const swing = -amp * sin(TAU * legPhase - 0.35)
    const L = b.upperArm + b.foreArm
    // hand target: hanging, swung, or raised for talk or browse
    let hx = sx + sd * b.armOut * L * 0.5
    let hy = sy - L * 0.93 * cos(swing)
    let hz = sz + L * 0.93 * sin(swing) + 0.03
    // talking: hands come up and move with the words (one side more)
    const tg = talk * (k === 0 ? 1 : 0.55) * (0.6 + 0.4 * (s.gesture ?? 0))
    const wob = sin(t * (3.1 + k) + b.seed) * 0.06
    hx = mix(hx, sx + sd * 0.05 - sd * 0.08, tg)
    hy = mix(hy, sy - 0.32 * L + wob, tg)
    hz = mix(hz, sz + 0.42 * L + wob * 0.5, tg)
    // browsing at a stall: the near hand reaches toward the counter
    const br = browse * (k === 1 ? 1 : 0.2) * (0.75 + 0.25 * sin(t * 0.9 + b.seed))
    hx = mix(hx, sx - sd * 0.05, br)
    hy = mix(hy, sy - 0.35 * L, br)
    hz = mix(hz, sz + 0.75 * L, br)
    // sitting: hands on the thighs
    hx = mix(hx, sx - sd * 0.06, sit)
    hy = mix(hy, seatY + 0.12, sit)
    hz = mix(hz, sz + 0.32, sit)
    v3(out, iW, hx, hy, hz)
    reach(out, iS, iE, iW, b.upperArm, b.foreArm, sd * 0.3, -0.2, -1) // elbows bend back and out
  }

  // ---- legs ----
  for (let k = 0; k < 2; k++) {
    const sd = k === 0 ? 1 : -1
    const iH = k === 0 ? J.lHip : J.rHip
    const iK = k === 0 ? J.lKnee : J.rKnee
    const iA = k === 0 ? J.lAnkle : J.rAnkle
    const iT = k === 0 ? J.lToe : J.rToe
    const hx = px + sd * b.hipW * 0.5 * cos(twist)
    const hz = pz - sd * b.hipW * 0.5 * sin(twist)
    v3(out, iH, hx, py, hz)
    const fx = feet[k * 3], fy = feet[k * 3 + 1], fz = feet[k * 3 + 2]
    const r = roll[k] * (1 - sit)
    // the ankle sits above the heel; the toe roll lifts heel or toe
    const ax = fx, ay = fy + b.ankle + max(0, r) * b.foot * 0.55, az = fz - 0.25 * b.foot * cos(r)
    v3(out, iA, ax, ay, az)
    reach(out, iH, iK, iA, b.thigh, b.shin, 0.05 * sd, 0.1, 1) // knees bend forward
    const fa = out[iA * 3 + 1]
    v3(out, iT, out[iA * 3], max(fy + 0.01, fa - b.ankle + b.foot * 0.75 * sin(-min(r, 0)) * 0.6), out[iA * 3 + 2] + b.foot * 0.85 * cos(r))
  }
  return out
}

/** Speed of a planted foot in the local frame (m/s) between two poses at walk = 1: zero means no skating. */
export function footSkate(b, v, dt = 1 / 120) {
  const a = new Float32Array(JOINT_COUNT * 3), c = new Float32Array(JOINT_COUNT * 3)
  let worst = 0
  const Lc = cycleLength(b, v)
  for (let i = 0; i < 200; i++) {
    const p0 = i / 200
    poseInto(a, b, { phase: p0, speed: v, walk: 1 })
    poseInto(c, b, { phase: p0 + (v * dt) / Lc, speed: v, walk: 1 })
    for (const ia of [J.lAnkle, J.rAnkle]) {
      // planted: the foot is on the ground (lift zero) in both poses
      if (a[ia * 3 + 1] > b.ankle + 0.002 + b.foot * 0.3 || c[ia * 3 + 1] > b.ankle + 0.002 + b.foot * 0.3) continue
      const p = (p0 + (ia === J.rAnkle ? 0.5 : 0)) % 1
      if (p > b.stance - 0.05 || p < 0.05) continue
      // in the world the root moves forward by v dt: the foot's world speed
      const dz = c[ia * 3 + 2] - a[ia * 3 + 2] + v * dt
      worst = max(worst, abs(dz) / dt)
    }
  }
  return worst
}
