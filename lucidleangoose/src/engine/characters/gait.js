// The shared biped pose function: one procedural gait for every person in every world.
// Metres, seconds, radians. Local frame: +Z forward, +Y up, +X the character's left.
// The gait phase advances with distance walked, not with the clock, so a planted
// foot holds still on the ground at any speed (Drift's rule; drift-city skill,
// "Planted feet"). Per-character parameters (bodyParams) change stride, cadence,
// weight, posture, arm swing and bounce; state weights (walk, sit, talk, browse)
// blend continuously, so a change of state never pops.
// Design and limits: docs/characters-20261215.md, section 2. The skeleton's proportions: biped.js.
import { bipedLengths } from './biped.js'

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
/** The share of a stance foot's travel ahead of the hip (it lands nearer the body than it leaves). */
const FRONT = 0.42
/** The foot's angle at toe-off (rad, heel up): about 55 degrees to the ground in published walking. */
const TOE_OFF = 0.95
/** The ball of the foot ahead of the ankle, as a share of the foot's length. */
const BALL = 0.62
/** The Froude number (v^2 / (g leg)) of the fastest walk: over it a person lopes or runs. Kram, Domingo and Ferris
 * (1997) measured the walk-run transition at about 0.5 in simulated low gravity; 0.75 here, for the suit's weighted
 * boots and a city's floors (a choice, docs/characters-20261215.md section 13). */
export const WALK_FR = 0.75
/** The preferred pace as a share of the fastest walk, at most (Titan: about 0.84 m/s). */
const PACE_FR = 0.88
/** The share of people who lope at their ordinary pace in low gravity (the rest lope only over walkMax). */
export const LOPERS = 0.15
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
export function bodyParams(seed, { age = 35, build, height, mood = 0, gravity = 9.81, indoors = false } = {}) {
  const r = (k) => hash01(seed, k, 7001)
  const child = age < 14
  const elder = age > 64
  const H = height ?? (child ? 1.05 + 0.03 * (age - 6) + 0.08 * r(1) : 1.52 + 0.36 * r(1) - (elder ? 0.04 : 0))
  if (!Number.isFinite(H) || H <= 0) throw RangeError('Invalid stature')
  const weight = build ?? clamp(0.15 + 0.7 * r(2) + (elder ? 0.1 : 0))
  const lengths = bipedLengths(H, weight)
  const leg = lengths.leg
  // the fastest walk the gravity allows (Froude number v^2 / (g leg) at most WALK_FR): 2.6 m/s on Earth, 0.95 m/s on
  // Titan. Above it a person lopes (low gravity) or runs; on Titan the preferred pace is held under it
  const walkMax = sqrt(WALK_FR * gravity * leg)
  const pace0 = (child ? 1.15 : elder ? 0.95 : 1.3) * (0.88 + 0.24 * r(3)) * (1 + 0.08 * mood)
  return {
    seed,
    age,
    H,
    weight,
    // the skeleton: one table for every level (biped.js BIPED; person-body.js builds the near level's anatomy on it)
    ...lengths,
    headR: lengths.headR * (child ? 1.25 : 1),
    // gait character
    pace: min(pace0, PACE_FR * walkMax * (0.92 + 0.16 * r(3))), // preferred m/s
    // cycle length at the preferred pace, in leg lengths: 1.5 gives a step of 0.7 m at 1.3 m/s for a 1.7 m adult
    // (published: about 0.7 to 0.8 m; the 1.38 before gave 0.62 m, which read as a shuffle)
    stride: (elder ? 1.32 : 1.5) * (0.92 + 0.16 * r(4)),
    stance: 0.6 + 0.03 * weight + (elder ? 0.03 : 0),
    lift: (child ? 0.15 : 0.12) * (0.8 + 0.4 * r(5)) * (elder ? 0.7 : 1),
    bounce: (child ? 0.035 : 0.018) * (0.7 + 0.6 * r(6)) * (1 + 0.5 * mood), // the far bake's bob (m); near, the legs' geometry gives it
    kneeMid: (0.05 + 0.06 * weight + (elder ? 0.08 : 0)) * (0.8 + 0.4 * r(6)), // knee flexion at mid-stance, rad (5 to 15 degrees)
    sway: (0.012 + 0.03 * weight) * (0.7 + 0.6 * r(7)),
    armSwing: (0.28 + 0.3 * r(8)) * (elder ? 0.6 : 1) * (1 + 0.25 * mood),
    armOut: 0.08 + 0.1 * weight,
    posture: (elder ? 0.2 : 0.02) + 0.06 * r(9) - 0.05 * mood, // forward lean, rad
    headUp: 0.05 * mood - (elder ? 0.12 : 0),
    hipTwist: 0.06 + 0.06 * r(10),
    asym: (r(11) - 0.5) * 0.25, // a little of one arm more than the other
    phase0: r(12),
    // low gravity (Titan, 1.35 m/s^2): over walkMax a lope, a short float between steps (gaitShape); 0 on Earth and
    // indoors (rooms: floors, no room to lope). A few people (LOPERS) lope from 0.8 of walkMax, at their ordinary pace
    gravity,
    walkMax,
    lope: indoors ? 0 : clamp((9.81 - gravity) / 7.5),
    loper: r(17) < LOPERS,
    push: 0.17 + 0.08 * r(13), // vertical speed at take-off of a lope step at walkMax, m/s (0.25 to 0.37 s of float)
    stanceTime: (child ? 0.34 : 0.42) + 0.1 * r(14), // s on the ground a lope step
    drift: [r(15) * 6.28, r(16) * 6.28], // phases of the slow variation of step and swing
  }
}

/**
 * The gait at speed v: { Lc (m a cycle), beta (stance share of a foot), k (the lope's weight), flight (s in the
 * air a step), apex (m, the pelvis's rise in it) }. On Earth a walk (beta > 0.5, double support); in low gravity,
 * moving at a purpose, a lope: each step a stance of stanceTime and a ballistic flight of 2 vy / g, so the
 * cycle is 2 (stance + flight) s long and the stance share under a half.
 */
export function gaitShape(b, v) {
  const walkL = b.stride * b.leg * clamp(0.6 + 0.4 * (v / b.pace), 0.55, 1.45)
  const walkBeta = b.stance - 0.04 * clamp(v / b.pace - 1, -1, 1)
  const k = lopeWeight(b, v)
  if (k <= 0) return { Lc: walkL, beta: walkBeta, k: 0, flight: 0, apex: 0 }
  const vy = b.push * clamp(v / (b.walkMax ?? b.pace), 0.6, 1.25)
  const flight = (2 * vy) / b.gravity
  const T = 2 * (b.stanceTime + flight)
  return { Lc: mix(walkL, Math.max(walkL, v * T), k), beta: mix(walkBeta, b.stanceTime / T, k), k, flight, apex: (b.gravity * flight * flight) / 8 }
}

/** The lope's weight at speed v (0 walking .. 1 a full lope): over walkMax in low gravity, or from 0.8 of it for a
 * loper (b.loper); 0 on Earth and indoors. The far bake reads it too (body.js). */
export function lopeWeight(b, v) {
  const lope = b.lope ?? 0
  if (lope <= 0) return 0
  const wm = b.walkMax ?? b.pace
  const from = b.loper ? 0.8 * wm : wm
  return lope * clamp((v - from) / (0.25 * wm))
}

/** The cycle length (m, one step of each foot) at speed v (m/s). */
export function cycleLength(b, v) {
  return gaitShape(b, v).Lc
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

// smooth stand-ins (1 cm wide) for max(0, x) and max(a, b): the pelvis's height has no corner where a foot starts
// or stops holding it
const SOFT = 0.01
const softPlus = (x) => (x > 20 * SOFT ? x : SOFT * Math.log1p(Math.exp(x / SOFT)))
const softMax = (a, b) => Math.max(a, b) + SOFT * Math.log1p(Math.exp(-Math.abs(a - b) / SOFT))
const SOFT_ZERO = softMax(softPlus(0), 0)

/** The knee in the swing (rad) at u (0 toe-off .. 1 heel strike): published walking (Perry and Burnfield 2010; Winter
 * 2009) has about 35 degrees at toe-off, a peak of about 60 a third of the way through the swing, nearly straight
 * (6 degrees) at heel strike. */
function swingKnee(u) {
  return u < 0.3 ? mix(0.75, 1.08, smooth(u / 0.3)) : mix(1.08, 0.12, smooth((u - 0.3) / 0.7))
}

/**
 * Write the pose into out (Float32Array of JOINT_COUNT * 3, local frame).
 * s: { phase (cycles, from distance), speed (m/s), walk, sit, talk, browse, carry (0..1 weights),
 *      lookYaw, lookPitch (rad), lean (rad, sideways, into a turn), surge (rad, forward, from
 *      acceleration), stumble [x, z] (m, a push the body is recovering from), t (s, clock for breath
 *      and idle), gesture (0..1 envelope), nod (0..1), seat (m, seat height), groundL, groundR
 *      (m, ground under each foot relative to the root), handClearance (m from the midline),
 *      hemSide (m along local +X), freeHands (0..1 share of free swing) }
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
  const shape = gaitShape(b, max(v, 0.3))
  const Lc = shape.Lc
  const beta = shape.beta
  // the lope's weight (low gravity) and a slow drift of step height and swing, different for everybody, so no two
  // cycles are the same (two incommensurate periods of the distance walked)
  const lk = shape.k * m
  const drift = b.drift ? 1 + 0.14 * sin(TAU * phase * 0.37 + b.drift[0]) + 0.08 * sin(TAU * phase * 1.13 + b.drift[1]) : 1
  const breath = sin(t * (1.6 + 0.4 * hash01(b.seed, 3)) + b.phase0 * TAU)
  // idle weight shift: slow, different for everybody
  const shift = (1 - m) * (1 - sit) * 0.03 * sin(t * 0.37 + b.phase0 * 9) * (0.6 + b.weight)
  const gL = s.groundL ?? 0, gR = s.groundR ?? 0
  const st = s.stumble ?? null
  const stx = st ? st[0] : 0, stz = st ? st[1] : 0

  // ---- feet (each leg a phase half a cycle apart) ----
  // A stance foot lands a little ahead of the hip (FRONT of its travel) and leaves further behind, where the heel has
  // risen (the toe-off rocker); the heel strikes with the toes up. Published walking (Perry and Burnfield 2010;
  // Winter 2009): heel rise from about 60 % of stance, the foot about 40 degrees down at toe-off, the knee nearly
  // straight at mid-stance and about 60 degrees at its swing peak, early in the swing.
  const feet = [0, 0, 0, 0, 0, 0] // lx ly lz rx ry rz
  const roll = [0, 0]
  const contact = [0, 0] // how much each foot bears weight (0 swinging .. 1 planted), smooth at strike and toe-off
  const bend = [0.1, 0.1] // the knee a planted leg is held at (rad)
  const swingU = [-1, -1] // where each foot is in its swing (0..1), -1 planted
  const preU = [0, 0] // where a foot is in its pre-swing (the end of its stance)
  const kneeMid = b.kneeMid ?? 0.12
  let support = 0 // which side bears weight (-1 right .. 1 left), for the sway
  const front = FRONT * Lc * beta
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? 1 : -1
    let p = phase + (k === 0 ? 0 : 0.5)
    p -= Math.floor(p)
    let z, lift = 0
    if (p < beta) {
      const u = p / beta
      z = front - Lc * beta * u
      // heel strike (toes up) to foot flat by 12 %, flat, then the heel rises from half of stance
      roll[k] = (u < 0.12 ? -0.25 * (1 - u / 0.12) ** 2 : u > 0.5 ? TOE_OFF * smooth((u - 0.5) / 0.5) : 0) * m
      support += side * sin(u * Math.PI)
      // pre-swing: the leg lets go of the pelvis over the last 15 % of the stance (the knee then bends as the ankle
      // follows it, below)
      contact[k] = 1 - smooth(clamp((u - 0.85) / 0.15))
      if (u > 0.8) (swingU[k] = -2), (preU[k] = u)
      // the stance knee (published curves): about 15 degrees at loading, kneeMid at mid-stance, 40 at toe-off
      bend[k] = u < 0.15 ? mix(0.12, 0.3, smooth(u / 0.15)) : u < 0.45 ? mix(0.3, kneeMid, smooth((u - 0.15) / 0.3)) : u < 0.7 ? mix(kneeMid, 0.12, smooth((u - 0.45) / 0.25)) : mix(0.12, 0.75, smooth((u - 0.7) / 0.3))
    } else {
      const u = (p - beta) / (1 - beta)
      swingU[k] = u
      z = front - Lc * beta + Lc * beta * quintic(u)
      // Opt-in swing experiment. Each width is a fraction of swing.
      // Match the stance speed at the chosen end, with zero displacement,
      // velocity and acceleration correction where it rejoins the swing.
      // Keep off for crowds (longer toe slides in the fast-walk sweep).
      if (b.swingEdge) {
        const edge = min(u, 1 - u), width = min(0.5, (u < 0.5 ? b.swingEdge.lift : b.swingEdge.land) ?? 0)
        if (edge < width) z += (u < 0.5 ? -1 : 1) * Lc * (1 - beta) * edge * (1 - edge / width) ** 3
      }
      // the ankle's rise peaks a third of the way through the swing (the knee's peak), the foot skims the ground at
      // mid-swing and comes down level (45.56 u^2 (1 - u)^4 has its peak, 1, at u = 1/3)
      lift = 45.5625 * u * u * (1 - u) ** 4 * (b.lift * drift + 0.05 * lk) * b.leg
      roll[k] = (TOE_OFF * (1 - smooth(clamp(u / 0.6))) - 0.25 * smooth(clamp((u - 0.55) / 0.45))) * m
      // the next step takes hold of the pelvis over the last 30 % of the swing
      contact[k] = smooth(clamp((u - 0.7) / 0.3))
      bend[k] = swingKnee(u)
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
  // the ankles (the heel's rise lifts the ankle about the ball of the foot)
  const ankles = [0, 0, 0, 0, 0, 0]
  for (let k = 0; k < 2; k++) {
    const r = roll[k] * (1 - sit)
    ankles[k * 3] = feet[k * 3]
    // about the ball of the foot (BALL of the foot's length ahead of the ankle) when the heel is up
    const up = max(0, r)
    ankles[k * 3 + 1] = feet[k * 3 + 1] + b.ankle + sin(up) * b.foot * BALL
    ankles[k * 3 + 2] = feet[k * 3 + 2] - 0.25 * b.foot + (1 - cos(up)) * b.foot * BALL
  }

  // ---- pelvis ----
  // Nearly straight legs at mid-stance (kneeMid, 5 to 15 degrees), and as low as the planted legs need in double
  // support: each foot bearing weight holds the pelvis within reach of a straight leg (the inverted pendulum). The
  // bob is that geometry, about 4 cm at a walk; it is not added. A soft minimum keeps the joints smooth.
  const legL = b.thigh + b.shin
  const kneeNow = mix(0.05, kneeMid, m)
  const base = Math.min(gL, gR)
  const topY = base + b.ankle + legL * cos(kneeNow / 2)
  let deficit = 0
  if (m > 0) {
    const need2 = [0, 0]
    for (let k = 0; k < 2; k++) {
      if (contact[k] <= 0) continue
      const reachL = legL * cos(bend[k] / 2) * 0.9995
      // from the hip joint itself (the pelvis's sway and twist, as the legs below place it)
      const sd = k === 0 ? 1 : -1, tw = b.hipTwist * m * sin(TAU * phase)
      const dx = ankles[k * 3] - (b.sway * m * support + shift + stx + sd * b.hipW * 0.5 * cos(tw))
      const dz = ankles[k * 3 + 2] - (stz - sd * b.hipW * 0.5 * sin(tw))
      const ry = ankles[k * 3 + 1] + sqrt(max(0, reachL * reachL - dx * dx - dz * dz))
      // smooth everywhere (no kink when a foot starts to hold the pelvis down): a soft ramp, then a soft maximum
      const need = topY + SOFT_ZERO - ry
      const dk = contact[k] * softPlus(need)
      need2[k] = dk
    }
    deficit = softMax(need2[0], need2[1])
  }
  // (the soft stand-ins are never under the true needs: aimed SOFT_ZERO higher, the pelvis is never out of a leg's reach)
  let walkY = topY + (SOFT_ZERO - deficit) * m
  // the lope: the pelvis flies a parabola between steps (apex g T^2 / 8) and the knees give in each stance
  if (lk > 0) {
    let u2 = phase * 2
    u2 -= Math.floor(u2)
    const st = 2 * beta
    walkY += lk * (u2 < st ? -0.035 * b.leg * sin((Math.PI * u2) / st) : 4 * shape.apex * ((u2 - st) / (1 - st)) * (1 - (u2 - st) / (1 - st)))
  }
  const seatY = (s.seat ?? 0.46) + 0.04
  const py = mix(walkY + 0.006 * breath * (1 - m), seatY, sit)
  const px = b.sway * m * support + shift + stx
  const pz = mix(0, -0.1, sit) + stz
  v3(out, J.pelvis, px, py, pz)
  // the swing ankle: the knee follows the published swing curve (about 35 degrees at toe-off, 60 a third of the way
  // through the swing, nearly straight at heel strike), so the ankle is no farther from the hip than that knee allows;
  // the path above keeps it clear of the ground
  if (m > 0) {
    const l = 0.5 * (b.thigh + b.shin)
    for (let k = 0; k < 2; k++) {
      const u = swingU[k]
      if (u === -1) continue
      const pre = u === -2
      const kn = pre ? bend[k] : swingKnee(u)
      const D = 2 * l * cos(kn / 2)
      const dx = ankles[k * 3] - (px + (k === 0 ? 1 : -1) * b.hipW * 0.5), dz = ankles[k * 3 + 2] - pz
      const y = py - sqrt(max(0, D * D - dx * dx - dz * dz))
      const need = y - ankles[k * 3 + 1]
      if (need > 0) ankles[k * 3 + 1] += need * (pre ? smooth((preU[k] - 0.8) / 0.2) : 1) * m * (1 - sit)
    }
  }

  // ---- torso: posture, the lean of speed and acceleration, the twist against the legs ----
  const lean = b.posture + 0.05 * m * clamp(v / b.pace, 0, 1.6) + 0.1 * lk + (s.surge ?? 0) + 0.12 * browse - 0.1 * sit + 0.04 * stz * 10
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
    const amp = b.armSwing * (1 + sd * b.asym) * m * clamp(0.5 + 0.6 * (v / b.pace), 0.4, 1.5) * (1 - 0.45 * lk) * (2 - drift)
    const swing = -amp * sin(TAU * legPhase - 0.35)
    const L = b.upperArm + b.foreArm
    // the elbow: 15 degrees hanging, bending to about 35 as the arm swings forward and a little after it (the
    // forearm lags the upper arm); a fixed reach of 0.93 L held it at 43 degrees through the whole swing, which read
    // as a stiff arm swung from the shoulder (published walking: about 15 to 40 degrees)
    const flex = 0.26 + 0.35 * m * (0.5 - 0.5 * sin(TAU * legPhase - 0.85)) * clamp(amp / 0.25)
    const reachD = sqrt(b.upperArm * b.upperArm + b.foreArm * b.foreArm + 2 * b.upperArm * b.foreArm * cos(flex))
    // hand target: hanging, swung, or raised for talk or browse (a lope holds the arms out a little, for balance)
    let hx = sx + sd * (b.armOut + 0.22 * lk) * L * 0.5
    let hy = sy - reachD * cos(swing)
    let hz = sz + reachD * sin(swing) + 0.03
    const fit = s.handClearance > 0 ? (s.freeHands ?? 1) : 0
    if (fit > 0) {
      // The wrist can come back in as it swings past the coat.
      // Leave space for the forearm still passing the waist.
      const slope = .65 * (hz - cz) / s.handClearance
      const width = s.handClearance / sqrt(1 + slope * slope)
      const room = width + max(0, sd * (s.hemSide ?? 0)) - sd * (hx - cx)
      hx += sd * fit * max(0, room)
    }
    // The outward and forward biases set the swing direction. Keep the
    // shoulder-to-wrist length specified by the elbow bend.
    if ((m > 0 || fit > 0) && !(s.carry >= 1)) {
      const dx = hx - sx, dy = hy - sy, dz = hz - sz
      const q = 1 + max(m, fit) * (reachD / sqrt(dx*dx + dy*dy + dz*dz) - 1)
      hx = sx + dx * q
      hy = sy + dy * q
      hz = sz + dz * q
    }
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
    // carrying a box: an under-grip, the wrists under the box's bottom 0.13 H apart, the forearms forward and the
    // elbows bent about 90 degrees (the swing gone). The box rests on the hands (person-field.js boxAt); the hands
    // were at its sides before, and the forearms went into it
    const cr = clamp(s.carry ?? 0) * (1 - sit)
    // Optional full wrist separation in metres for a wider load.
    hx = mix(hx, cx + sd * (s.carrySpan == null ? 0.065 * b.H : 0.5 * s.carrySpan), cr)
    hy = mix(hy, sy - 0.5 * L + 0.01 * sin(TAU * phase * 2 - 0.6), cr)
    hz = mix(hz, sz + 0.44 * L, cr)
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
    // the ankle sits above the heel; the toe roll lifts heel or toe (computed with the feet)
    v3(out, iA, ankles[k * 3], ankles[k * 3 + 1], ankles[k * 3 + 2])
    reach(out, iH, iK, iA, b.thigh, b.shin, 0.05 * sd, 0.1, 1) // knees bend forward
    const fa = out[iA * 3 + 1]
    // the toe: up at heel strike (toes raised), on the ground while the heel rises about the ball, then off with the foot
    v3(out, iT, out[iA * 3], max(fy + 0.01, fa - b.ankle - sin(max(0, r)) * b.foot * BALL + b.foot * 0.45 * sin(-min(r, 0))), out[iA * 3 + 2] + b.foot * (r > 0 ? BALL * cos(r) + 0.85 - BALL : 0.85 * cos(r)))
  }
  return out
}

/** Speed of a planted foot in the local frame (m/s) between two poses at walk = 1: zero means no skating. The point
 * on the ground is the ankle while the foot is flat and the toe (the ball) once the heel has risen. */
export function footSkate(b, v, dt = 1 / 120) {
  const a = new Float32Array(JOINT_COUNT * 3), c = new Float32Array(JOINT_COUNT * 3)
  let worst = 0
  const Lc = cycleLength(b, v)
  const beta = gaitShape(b, v).beta
  for (let i = 0; i < 200; i++) {
    const p0 = i / 200
    poseInto(a, b, { phase: p0, speed: v, walk: 1 })
    poseInto(c, b, { phase: p0 + (v * dt) / Lc, speed: v, walk: 1 })
    for (const [ia, it] of [[J.lAnkle, J.lToe], [J.rAnkle, J.rToe]]) {
      const p = (p0 + (ia === J.rAnkle ? 0.5 : 0)) % 1
      // planted: well inside the stance (the pre-swing lifts the toe at its end)
      if (p > beta * 0.8 || p < 0.05) continue
      const j = a[ia * 3 + 1] > b.ankle + 0.003 || c[ia * 3 + 1] > b.ankle + 0.003 ? it : ia
      // in the world the root moves forward by v dt: the foot's world speed
      const dz = c[j * 3 + 2] - a[j * 3 + 2] + v * dt
      worst = max(worst, abs(dz) / dt)
    }
  }
  return worst
}
