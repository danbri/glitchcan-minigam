// Rotary gallop on a level surface. The two pairs exchange leads: the
// inside forepaw lands last and the outside hind paw lands second.
// Phase zero is the end of gathered suspension. Contact fractions and
// speeds below are rig fits, not measurements of the animal.
import { gallopPlan as plan } from './gallop-plan.js'
import { minJerk } from './whole-body.js'

const { sin, cos, PI, max, min, abs } = Math
const clamp = (v, lo, hi) => min(hi, max(lo, v))
const tau = 2 * PI

export function rotaryLeg(limb, inside) {
  const late = (limb.side === inside) === limb.fore
  return {
    l: limb,
    root: limb.attach.slice(),
    late,
    onset: (limb.fore ? plan.fore : 0) + (late ? plan.stagger : 0),
    anchor: null,
    down: false,
    duty: plan.maxDuty,
  }
}

// Forecast the middle of contact along a circular arc, so inside and
// outside paws have distinct ground speeds. Use the neutral root as
// the reference, independent of current shoulder glide / pelvic tuck.
function land(s, p, seconds) {
  const a = s.yaw + s.turn * seconds
  const h = (a + s.yaw) / 2
  const k = (a - s.yaw) / 2
  const travel = s.speed * seconds * (abs(k) < 1e-5 ? 1 : sin(k) / k)
  const x = p.root[0] + (s.lateralSpeed ?? 0) * seconds + s.scale * 0.27 * sin(clamp(s.lean + s.rollRate * min(0.06, seconds), -0.48, 0.48))
  const z = p.root[2] + s.scale * ((p.l.fore ? 0.006 : 0.017) + (p.late ? 0.014 : -0.014))
  return [
    s.x + travel * sin(h) + x * cos(a) + z * sin(a),
    s.z + travel * cos(h) - x * sin(a) + z * cos(a),
  ]
}

export function gallopStep(s, paws, dt) {
  // Froude similarity for the support clock. Steering still uses real
  // metres, local gravity and the actual velocity of the dog.
  const scale = s.scale
  const timeScale = Math.sqrt(scale)
  const lengthen = clamp((s.speed / timeScale - 1.7) / 2.6, 0, 1)
  const cycle = (0.369 - 0.057 * lengthen) * timeScale
  s.phase += dt / cycle
  s.t += dt
  s.extension = cos(tau * (s.phase - 0.44))
  // Move both physical attachment points and the field landmarks that
  // ride on them. Protract the scapula on reach, tuck hips on recovery.
  s.tuck = 0.5 * (1 - s.extension)
  s.pelvis = scale * (0.056 * s.tuck - 0.012)
  let normal = 0
  for (const p of paws) {
    const stride = s.phase % 1
    const phase = stride < p.onset ? stride + 1 - p.onset : stride - p.onset
    const fore = p.l.fore
    const outside = max(0, -s.turn * p.l.side)
    const measured = clamp(
      (fore ? 0.312 : 0.3) - 0.071 * lengthen - 0.026 * outside,
      plan.minDuty,
      plan.maxDuty,
    )
    // Latch duty at strike. Shortening an active stance halfway through
    // changes its impulse and can cause a second, spurious touchdown.
    if (!p.anchor || phase < p.phase) p.duty = measured
    p.phase = phase
    const was = p.down
    p.down = stride >= p.onset && stride < p.onset + p.duty
    p.u = p.down ? 0 : (phase - p.duty) / (1 - p.duty)
    const lead = dt + 0.003 * outside
    if (!p.anchor || (!was && p.down)) p.anchor = land(s, p, (0.5 * p.duty - phase) * cycle + lead)
    const l = p.l
    l.attach[2] = p.root[2] + (fore ? scale * 0.026 * cos(tau * (phase + 0.085)) : s.pelvis)
    // Slide down the rib cage as the outer leg extends during braking.
    const loadSide = max(0, l.side * s.lean)
    l.attach[1] = p.root[1] + scale * (fore ? -0.026 * loadSide : 0.009 * s.tuck)
    const u = p.u
    p.x = p.anchor[0]
    p.z = p.anchor[1]
    if (!p.down) {
      const end = land(s, p, (1 - phase + 0.5 * measured) * cycle + lead)
      const w = minJerk(u)
      // Keep a recovering paw on its own side as the body turns. It folds
      // behind, passes beneath the trunk and reaches ahead of the girdle.
      const catchUp = minJerk(min(1, min(u, 1 - u) * 5))
      const x = l.attach[0] + scale * 0.22 * sin(s.lean)
      // Open the reach in suspension, leaving space for the other paw
      // during collection. The rear hock trails beyond the pelvis.
      const sweep = -cos(PI * (1.45 * u - 0.225))
      const z =
        l.attach[2] +
        scale * sweep * (fore ? 0.184 + 0.056 * sweep : 0.218 - 0.07 * sweep + 0.041 * lengthen * max(0, -sweep))
      const c = cos(s.yaw),
        d = sin(s.yaw)
      const reachX = s.x + c * x + d * z + s.vx * dt
      const reachZ = s.z - d * x + c * z + s.vz * dt
      p.x += (end[0] - p.x) * w
      p.z += (end[1] - p.z) * w
      p.x += (reachX - p.x) * catchUp
      p.z += (reachZ - p.z) * catchUp
    }
    // The bank brings the inside shoulder closer to the deck. Leave room
    // for the elbow and stifle to fold without exceeding joint limits.
    p.lift =
      scale * ((fore ? 0.105 : 0.099) - 0.066 * max(0, -l.side * s.lean)) *
      sin(PI * u) *
      (1 + 0.16 * cos(PI * u))
    p.weight = p.down ? (((fore ? 0.277 : 0.223) * PI) / (2 * p.duty)) * sin((PI * phase) / p.duty) : 0
    normal += p.weight
  }
  return normal
}
