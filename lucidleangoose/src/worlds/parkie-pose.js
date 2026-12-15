// The parking bot's skeleton and pose (docs/parkie-20261215.md).
// Pure: metres, seconds; joint positions in the actor's frame (+Z forward,
// +Y up, +X its left, the ground at y = 0); rotations as Euler XYZ degrees,
// as the field graph takes them (the transforms of public/characters/parkie.json).
// One good leg (its left, +X) that steps, one bent strut on a caster wheel (its
// right) that rolls: the limp. Two arms: a paddle (left) and a claw (right).
// Nothing here chooses what the bot does; parkie-mind.js does.

const { sin, cos, sqrt, hypot, atan2, PI, min, max, abs } = Math
const DEG = 180 / PI
const clamp = (u, a = 0, b = 1) => max(a, min(b, u))
const ease = (u) => u * u * (3 - 2 * u)
const mix = (a, b, t) => a + (b - a) * t

/** Metres travelled in one gait cycle (one step of the good leg). */
export const STRIDE = 0.64
/** Fraction of the cycle with the good foot on the ground. */
export const STANCE = 0.6
/** Bone lengths (metres): thigh and shank of the good leg, upper arm and forearm. */
export const BONES = Object.freeze({ thigh: 0.36, shank: 0.36, upper: 0.3, fore: 0.28 })
/** The caster wheel's radius (metres). */
export const CASTER_R = 0.09
/** Body-frame joint anchors (metres from the pelvis). */
const HIP = [0.15, -0.05, 0]
const STRUT = [-0.15, -0.05, -0.02]
const SHOULDER = [0.43, 0.9, 0.02]
/** The pelvis height at rest (metres). */
export const PELVIS_Y = 0.79

/** Rotate v by Euler XYZ degrees (three.js order: R = Rx Ry Rz). */
export function rotateXYZ(v, [ax, ay, az]) {
  let [x, y, z] = v
  const cz = cos(az / DEG),
    sz = sin(az / DEG)
  ;[x, y] = [x * cz - y * sz, x * sz + y * cz]
  const cy = cos(ay / DEG),
    sy = sin(ay / DEG)
  ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
  const cx = cos(ax / DEG),
    sx = sin(ax / DEG)
  ;[y, z] = [y * cx - z * sx, y * sx + z * cx]
  return [x, y, z]
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]

/** Two-bone solve: the middle joint between a and c, bent towards `pole` (a unit direction). */
export function twoBone(a, c, l1, l2, pole) {
  const d = sub(c, a)
  const len = hypot(...d) || 1e-6
  const reach = min(len, l1 + l2 - 1e-4)
  const u = scale(d, 1 / len)
  // distance along a-c to the foot of the middle joint, and its height off the line
  const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach)
  const off = sqrt(max(0, l1 * l1 - along * along))
  // pole without its component along u
  const k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2]
  let p = sub(pole, scale(u, k))
  const pl = hypot(...p) || 1
  p = scale(p, 1 / pl)
  return add(add(a, scale(u, along)), scale(p, off))
}

/** A joint `length` from `from`, pointing along yaw/pitch (radians; pitch 0 straight down, PI/2 forward). */
function reachOut(from, length, pitch, spread) {
  const v = length * cos(spread)
  return add(from, [length * sin(spread), -v * cos(pitch), v * sin(pitch)])
}

/**
 * The limp at a distance walked and a speed: phase 0..1 of the good leg's cycle, stance (its foot planted),
 * swing 0..1 (its lift), recover (its foot's return, 0..1), motion 0..1 (how much it walks) and lurch (how far
 * the cabinet falls onto the strut while the good leg swings).
 */
export function limpOf(distance = 0, speed = 0) {
  const motion = ease(clamp(abs(speed) / 0.5))
  const cycle = distance / STRIDE
  const phase = cycle - Math.floor(cycle)
  // the good foot: planted for STANCE of the cycle, a quintic swing after it (no skate)
  const u = max(0, (phase - STANCE) / (1 - STANCE))
  const swing = phase >= STANCE ? 16 * u * u * (1 - u) * (1 - u) : 0
  const recover = u * u * u * (10 - 15 * u + 6 * u * u)
  // the limp: while the good leg swings the cabinet falls onto the strut and the pelvis drops
  return { motion, phase, stance: phase < STANCE, swing, recover, lurch: motion * swing }
}

/**
 * Joint limits of a unit (degrees; the anatomy panel's sectors, parkie-anatomy.js). Signs follow the hinge axes
 * there: the hip and the shoulder turn about the cabinet's +X, negative forward (a raised arm is about -140); the
 * knee is positive as it bends; the elbow is measured in its own plane of bend (0 straight). The strut's bend is
 * welded (a fixed joint, no limits here). Every pose of the mind's behaviours stays inside these (sampled over
 * 4 minutes of both tempers: hip -34..-15, knee 38..61, shoulders -139..24, elbows 11..142, roll -8..0).
 */
export const JOINT_LIMITS = Object.freeze({
  hip: [-100, 30],
  knee: [-5, 135],
  shoulder: [-175, 45],
  elbow: [0, 160],
  caster: [-40, 40],
  roll: [-16, 6],
})

/**
 * The pose for a moment. All inputs are optional:
 *   time      seconds (breathing, shakes)
 *   distance  metres walked (the gait phase); speed m/s
 *   look      -1..1, turns the cabinet (it has no neck)
 *   wave      0..1 beckon with the paddle (waving a cab in)
 *   block     0..1 paddle held out flat, body squared up (stopping a cab)
 *   whack     0..1 the phase of a blow: the claw winds up, then strikes the cabinet's side
 *   strike    0..1 how much of the blow shows (eased in and out by the mind; default 1)
 *   grumble   0..1 claw shaken in the air, cabinet rocks, the ticket sticks out
 *   startle   0..1 eyes wide, jolts back (someone came near)
 *   flicker   0..1 the beacon's level (1: steady)
 *   scowl     0..1 the angle of the eye bars (0 level, 1 a deep frown)
 * Returns the channels of the field document (positions in metres, turns in degrees).
 */
export function parkiePose({
  time: t = 0,
  distance = 0,
  speed = 0,
  look = 0,
  wave = 0,
  block = 0,
  whack = 0,
  strike = 1,
  grumble = 0,
  startle = 0,
  flicker = 1,
  scowl = 0.55,
} = {}) {
  const { motion, phase: p, swing, recover, lurch } = limpOf(distance, speed)
  const breath = sin(t * 1.7)
  const shake = sin(t * 23) * grumble
  const footZ = STRIDE * (0.5 * STANCE - p + (p >= STANCE ? recover : 0)) * motion
  const roll = -4 - 7 * lurch + 1.2 * breath * (1 - motion) + 2.5 * shake - 3 * strike * sin(PI * whack)
  const pitch = 4 * motion + 3 * lurch - 7 * startle + 5 * block + 2 * grumble * sin(t * 7)
  const yaw = 28 * clamp(look, -1, 1) + 10 * strike * sin(PI * whack)
  const bodyTurn = [pitch, yaw, roll]
  const pelvis = [
    -0.02 * lurch - 0.02 * strike * sin(PI * whack),
    PELVIS_Y - 0.045 * lurch + 0.006 * breath - 0.03 * startle + 0.015 * motion * cos(2 * PI * p),
    0.02 * motion - 0.06 * startle,
  ]
  const at = (local) => add(pelvis, rotateXYZ(local, bodyTurn))
  // good leg
  const hip = at(HIP)
  const ankle = [HIP[0] + 0.02, 0.075 + 0.1 * swing, footZ + 0.02]
  const knee = twoBone(hip, ankle, BONES.thigh, BONES.shank, [0, 0.15, 1])
  // the strut: a fixed bend; the caster trails behind and rolls
  const strutTop = at(STRUT)
  const caster = [STRUT[0] - 0.03, CASTER_R, 0.04 - 0.03 * lurch]
  const strutKnee = add(mix3(strutTop, caster, 0.5), [-0.13, 0, -0.06])
  const casterSpin = ((distance / CASTER_R) * DEG) % 360
  // a wobble of the caster's swivel, worse when it carries the weight
  const casterYaw = 14 * sin(t * 3.1) * (0.3 + motion) + 9 * lurch
  // arms
  const out = {
    pelvis,
    bodyTurn,
    hip,
    knee,
    ankle,
    strutTop,
    strutKnee,
    caster,
    casterSpin,
    casterYaw,
    flicker: clamp(flicker),
    scowl: mix(8, 30, clamp(scowl)) * (1 - startle),
    eyeOpen: 1 + 1.3 * startle - 0.35 * grumble,
    ticket: 0.02 + 0.16 * grumble,
  }
  for (const side of [1, -1]) {
    const prefix = side > 0 ? 'paddle' : 'claw'
    const shoulder = at([side * SHOULDER[0], SHOULDER[1], SHOULDER[2]])
    let pitchU = 0.15 + 0.25 * motion * sin(2 * PI * p + (side > 0 ? 0 : PI)) + 0.03 * breath
    let spreadU = 0.12
    let pitchF = 0.9
    let spreadF = 0.05
    // the hand's turn (Euler XYZ degrees in the actor's frame): +Y of the hand is the stick or the fingers
    let turn
    if (side > 0) {
      // the paddle: carried low and forward; a beckon (forearm sweeps up and in); or held up beside the face to stop
      const beck = sin(t * 5.2)
      pitchU = mix(pitchU, 1.25, wave)
      spreadU = mix(spreadU, 0.75 + 0.1 * beck, wave)
      pitchF = mix(pitchF, 2.2 + 0.45 * beck, wave)
      spreadF = mix(spreadF, 0.2, wave)
      pitchU = mix(pitchU, 1.2, block)
      spreadU = mix(spreadU, 0.3, block)
      pitchF = mix(pitchF, 1.55, block)
      spreadF = mix(spreadF, 0.1, block)
      const carry = [140, 0, 0],
        waving = [-10, 30, 18 * beck - 15],
        stop = [-4, 0, 0]
      turn = carry.map((c, i) => mix(mix(c, waving[i], wave), stop[i], block))
    } else {
      // the claw: wind up (elbow out, forearm up) and strike the cabinet's side; or shake it at the sky.
      // The blow returns to rest at the ends of the phase (0 and 1), so a loop has no jump.
      const wind = strike * (whack < 0.5 ? ease(whack / 0.5) : 1 - ease(clamp((whack - 0.5) / 0.25)))
      const hit = strike * (whack < 0.5 ? 0 : whack < 0.75 ? ease((whack - 0.5) / 0.25) : 1 - ease((whack - 0.75) / 0.25))
      pitchU = mix(mix(pitchU, 0.45, wind), 0.3, hit)
      spreadU = mix(mix(spreadU, 1.4, wind), 1.1, hit)
      pitchF = mix(mix(pitchF, 0.5, wind), 1.5, hit)
      spreadF = mix(mix(spreadF, 2.3, wind), -1.25, hit)
      pitchU = mix(pitchU, 2.4, grumble)
      spreadU = mix(spreadU, 0.35, grumble)
      pitchF = mix(pitchF, 2.9 + 0.25 * shake, grumble)
      spreadF = mix(spreadF, 0.05, grumble)
      const hang = [180, 0, 0],
        up = [0, 0, -20 * shake],
        knock = [0, 0, -90]
      turn = hang.map((c, i) => mix(mix(mix(c, up[i], max(grumble, wind)), knock[i], hit), c, 0))
    }
    const elbow = reachOut(shoulder, BONES.upper, pitchU, side * spreadU)
    const wrist = reachOut(elbow, BONES.fore, pitchF, side * spreadF)
    out[prefix + 'Shoulder'] = shoulder
    out[prefix + 'Elbow'] = elbow
    out[prefix + 'Wrist'] = wrist
    out[prefix + 'Turn'] = turn
  }
  return out
}
function mix3(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

/** How far a planted good foot slides per metre walked (for tests: 0 when the gait is right). */
export function footSlip(speed = 0.6, dt = 1 / 120) {
  let worst = 0
  for (let d = 0; d < STRIDE * 3; d += speed * dt) {
    const a = parkiePose({ distance: d, speed })
    const b = parkiePose({ distance: d + speed * dt, speed })
    const phase = d / STRIDE - Math.floor(d / STRIDE)
    if (phase > 0.05 && phase < STANCE - 0.05) worst = max(worst, abs(b.ankle[2] + speed * dt - a.ankle[2]) / (speed * dt))
  }
  return worst
}
