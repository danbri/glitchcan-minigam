// A flapping flyer as a body in the air: lift, drag, thrust from the wing beat, gravity and wind, with the bank and
// the lift coefficient as its controls (bank-to-turn: it turns by tilting its lift, as birds, bats and aircraft do),
// and an autopilot that turns a wanted acceleration into those controls within the wing's limits (CL max, roll
// rate, thrust). A hit gives it a spin it cannot steer through until it has damped out (tumble, then recovery).
// Any winged character: Squibb the dragon (worlds/rooftop-stand.js), later gulls near the eye or a wyvern.
// Metres, kilograms, seconds; frame axes x, y up, z. No three.js. Docs: docs/rooftop-stand-20261215.md, section 4.

const { sin, cos, atan2, hypot, sqrt, max, min, abs, exp, PI } = Math
const G = 9.81
const clamp = (x, a, b) => max(a, min(b, x))

/**
 * Wing and body: mass (kg), area (m^2 of wing), clMax, cd0 (parasite drag), k (induced drag factor 1 / (pi e AR)),
 * thrust (newtons at full power: the beat's mean push), flapSpeed (m/s: the air the beat moves over the wing
 * when the body is slow, so a flyer can climb out of a stall by flapping hard), beat (Hz at full power), roll (rad/s
 * at most), rho (air density, kg/m^3; 1.2 at 235 m in winter).
 * Squibb: 1,800 kg, 60 m^2 (a 17 m span), CL max 1.6: he stalls at about 17 m/s, cruises at 25, dives to 55. Beat
 * 0.9 Hz at full power: the muscle wing's (squibb-body.js; Pennycuick gives 0.82 Hz for this size; at 1.4 Hz the
 * muscle stroke collapses: docs/squibb-anatomy-20261215.md, section 7.1).
 */
export const SQUIBB_WING = Object.freeze({ mass: 1800, area: 60, clMax: 1.6, cd0: 0.035, k: 0.06, thrust: 0.45 * 1800 * G, flapSpeed: 9, beat: 0.9, roll: 2.4, rho: 1.2, radius: 2.2 })

/**
 * A flyer's wing from a model's mass section (a field document's physics.mass, written by scripts/fields/build.mjs
 * from src/worlds/squibb-mass.js): its mass, centre of mass (com, body metres, z forward), inertia (kg m^2 about the
 * com, body axes) and the lift's arm (the cruise beat's centre of lift less the com's z: negative, behind the com,
 * a nose-down moment). A wing with an arm pitches (stepFlyer: f.trim; attitude); one without (SQUIBB_WING) does not.
 */
export function wingFromModel(mass, base = SQUIBB_WING) {
  if (!mass?.com || !mass?.inertia) return base
  const cruise = mass.lift?.beat?.find((b) => b.power === 0.6)?.z ?? mass.lift?.quarterChord
  return Object.freeze({ ...base, mass: mass.mass, com: mass.com.slice(), inertia: mass.inertia.map((r) => r.slice()), liftArm: cruise == null ? 0 : +(cruise - mass.com[2]).toFixed(3) })
}

/**
 * The steady pitch (rad, nose up +) that the lift's moment about the centre of mass trims a wing from a model to, at a
 * lift of `lift` newtons (default the weight: level flight): the moment L x arm / Ixx against the air's pitch damping
 * (1.1/s) and the pilot's trim (3/s), as the upset of a blow decays. 0 for a wing without an arm (SQUIBB_WING).
 */
export function trimPitch(wing, lift = wing.mass * G) {
  if (!wing.liftArm || !wing.inertia) return 0
  return (lift * wing.liftArm) / wing.inertia[0][0] / (1.1 * 3)
}

/** A flyer at p (frame metres), moving at v (m/s), wings level. */
export function createFlyer(wing = SQUIBB_WING, p = [0, 0, 0], v = [0, 0, 20]) {
  return {
    wing,
    p: p.slice(),
    v: v.slice(),
    bank: 0,
    cl: 0.5,
    power: 0.4,
    flap: 0,
    // the spin of a hit (roll, pitch rates, rad/s) and the angles it has turned the body through
    spin: [0, 0],
    upset: [0, 0],
    // the pitch the lift's arm trims the body to (rad; a wing from a model, wingFromModel), followed with a lag
    trim: 0,
    stunned: 0,
    // this step's forces (newtons) and the air speed, for the pose and the tests
    lift: 0,
    drag: 0,
    thrust: 0,
    air: 20,
    alpha: 0.1,
  }
}

// the air's velocity relative to the flyer, its speed and direction; u0: the lift's direction at zero bank (up,
// square to the air path); s: the lift's direction at 90 degrees bank to the right
function frame(f, wind) {
  const ax = f.v[0] - wind[0],
    ay = f.v[1] - wind[1],
    az = f.v[2] - wind[2]
  const speed = hypot(ax, ay, az) || 1e-6
  const e = [ax / speed, ay / speed, az / speed]
  let u0 = [-e[1] * e[0], 1 - e[1] * e[1], -e[1] * e[2]]
  const ul = hypot(...u0)
  u0 = ul > 1e-6 ? u0.map((x) => x / ul) : [0, 0, 1]
  // s = e x u0 (to the right of the path, seen from behind with y up and +z ahead: e = +z, u0 = +y gives s = -x)
  const s = [e[1] * u0[2] - e[2] * u0[1], e[2] * u0[0] - e[0] * u0[2], e[0] * u0[1] - e[1] * u0[0]]
  return { speed, e, u0, s }
}

/**
 * Controls from a wanted acceleration (m/s^2, frame axes; gravity is the flyer's to fight, not the caller's): the
 * lift's share of it sets the bank and CL, the share along the path the power (or the brake: wings spread, power 0).
 * Returns { bank, cl, power, brake, reachable } (reachable: the turn needs no more than CL max).
 */
export function autopilot(f, want, wind = [0, 0, 0]) {
  const w = f.wing
  const { speed, e, u0, s } = frame(f, wind)
  const q = 0.5 * w.rho * w.area * (speed * speed + (f.power * w.flapSpeed) ** 2)
  // the force wanted from the air: m (a - g)
  const F = [w.mass * want[0], w.mass * (want[1] + G), w.mass * want[2]]
  const along = F[0] * e[0] + F[1] * e[1] + F[2] * e[2]
  const perp = [F[0] - along * e[0], F[1] - along * e[1], F[2] - along * e[2]]
  const up = perp[0] * u0[0] + perp[1] * u0[1] + perp[2] * u0[2],
    side = perp[0] * s[0] + perp[1] * s[1] + perp[2] * s[2]
  // lift pointing down (a push over) only to 0.3 of CL max: bank past 90 degrees is not flown here
  let bank = atan2(side, max(up, 0.25 * abs(side))),
    lift = hypot(up, side)
  if (up < 0 && abs(side) < abs(up)) {
    bank = 0
    lift = up
  }
  bank = clamp(bank, -1.35, 1.35)
  const need = lift / q
  const cl = clamp(need, -0.3 * w.clMax, w.clMax)
  const drag = q * (w.cd0 + w.k * cl * cl)
  const push = along + drag
  return { bank, cl, power: clamp(push / w.thrust, 0, 1), brake: push < 0 ? clamp(-push / (q * 0.6), 0, 1) : 0, reachable: need <= w.clMax }
}

/**
 * Guidance: the acceleration that turns the path toward a direction and brings the speed to a value, kept apart (a
 * turn is asked of the lift, a speed change of the beat and the drag; mixing them, a turn back asks for a brake and
 * the flyer stalls in the turn). dir: [x, y, z] (any length); speed m/s; turn: 1/s (how fast the path's error closes);
 * pace: 1/s for the speed. Returns [x, y, z] m/s^2.
 */
export function steer(f, dir, speed, { turn = 1.6, pace = 0.6, wind = [0, 0, 0] } = {}) {
  const v = [f.v[0] - wind[0], f.v[1] - wind[1], f.v[2] - wind[2]]
  const sp = hypot(...v) || 1e-6
  const e = v.map((x) => x / sp)
  const dl = hypot(...dir) || 1
  const d = dir.map((x) => x / dl)
  // the error of the path: toward d, square to the path (more than 90 degrees off: a full-rate turn to the side
  // of d that is nearer, with a little climb so the turn does not lose height)
  let err = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]
  const dot = d[0] * e[0] + d[1] * e[1] + d[2] * e[2]
  const along = err[0] * e[0] + err[1] * e[1] + err[2] * e[2]
  err = err.map((x, k) => x - along * e[k])
  const el = hypot(...err)
  if (dot < 0 && el > 1e-6) err = err.map((x) => x / el)
  const a = err.map((x) => x * sp * turn)
  const s = pace * (speed - sp)
  return [a[0] + s * e[0], a[1] + s * e[1], a[2] + s * e[2]]
}

/**
 * One step (dt seconds; substeps of at most 1/120 s). control { bank, cl, power, brake } (the autopilot's, or the
 * pilot's own); while stunned the controls are ignored and the lift turns with the upset body. wind [x, y, z] m/s.
 */
export function stepFlyer(f, dt, control, wind = [0, 0, 0]) {
  const w = f.wing
  const n = max(1, Math.ceil(dt / (1 / 120)))
  const h = dt / n
  for (let i = 0; i < n; i++) {
    // controls: the bank at the roll rate, CL and power with lags (a wing's muscles are not instant)
    const stun = f.stunned > 0
    const c = stun ? { bank: f.bank, cl: 0.25, power: 0.15, brake: 0 } : control
    f.bank += clamp(wrap(c.bank - f.bank), -w.roll * h, w.roll * h)
    f.cl += (c.cl - f.cl) * (1 - exp(-h * 6))
    f.power += (c.power - f.power) * (1 - exp(-h * 3))
    const brake = c.brake ?? 0
    // the spin of a hit, damped by the air on the wings (roll damping is strong, pitch less)
    // the lift's moment about the centre of mass (a wing from a model: wingFromModel): a lift centre behind the com
    // pitches the nose down, ahead of it up, by the lift (in a 3 g pull-out three times the level trim). The pilot
    // flies at that attitude (the wing's CL is its own there), so it turns the body, not the path: the path is the
    // flyer's lift as before. Fed into the spin as an upset it cost the lift of a dive's pull-out and sent Squibb
    // into the ground in the rooftop stand's runs (docs/squibb-anatomy-20261215.md 11.2). While stunned no pilot
    // trims: it eases back to 0 with the upset.
    if (w.liftArm && w.inertia) f.trim += ((stun ? 0 : trimPitch(w, f.lift)) - f.trim) * (1 - exp(-h * (stun ? 0.8 : 3)))
    f.upset[0] += f.spin[0] * h
    f.upset[1] += f.spin[1] * h
    f.spin[0] *= exp(-h * 1.6)
    f.spin[1] *= exp(-h * 1.1)
    if (stun) {
      f.stunned -= h
      // a hurt flyer rights itself as the spin dies: the upset decays back toward wings level
      f.upset[0] *= exp(-h * 0.8)
      f.upset[1] *= exp(-h * 0.8)
    } else {
      f.upset[0] *= exp(-h * 3)
      f.upset[1] *= exp(-h * 3)
    }
    const { speed, e, u0, s } = frame(f, wind)
    // the beat: its frequency rises with the power; the push and the lift ripple with the down stroke
    f.flap += 2 * PI * w.beat * (0.55 + 0.45 * f.power) * h
    const stroke = 1 + 0.55 * sin(f.flap) * f.power
    const q = 0.5 * w.rho * w.area * (speed * speed + (f.power * w.flapSpeed) ** 2)
    const bank = f.bank + f.upset[0]
    // an upset body's wing meets the air at a wrong angle: less lift (pitch upset), turned (roll upset)
    const eff = cos(clamp(f.upset[1], -PI / 2, PI / 2))
    const cl = clamp(f.cl, -0.3 * w.clMax, w.clMax) * eff
    const L = q * cl * stroke
    const D = q * (w.cd0 + w.k * cl * cl + 0.9 * brake)
    const T = w.thrust * f.power * stroke
    const ld = [cos(bank) * u0[0] + sin(bank) * s[0], cos(bank) * u0[1] + sin(bank) * s[1], cos(bank) * u0[2] + sin(bank) * s[2]]
    for (let k = 0; k < 3; k++) {
      const a = (L * ld[k] - D * e[k] + T * e[k]) / w.mass - (k === 1 ? G : 0)
      f.v[k] += a * h
      f.p[k] += f.v[k] * h
    }
    f.lift = L
    f.drag = D
    f.thrust = T
    f.air = speed
    // angle of attack from CL (a lift slope of about 4.5 per radian)
    f.alpha = cl / 4.5
  }
  return f
}

const wrap = (a) => atan2(sin(a), cos(a))

/** A blow: a change of velocity (m/s) and a spin (roll, pitch rad/s); stunned for `stun` seconds. */
export function hitFlyer(f, dv, spin = [0, 0], stun = 1.5) {
  for (let k = 0; k < 3; k++) f.v[k] += dv[k]
  f.spin[0] += spin[0]
  f.spin[1] += spin[1]
  f.stunned = max(f.stunned, stun)
}

/**
 * The flyer's attitude for its drawing: yaw (about y, from +z toward +x: three.js rotation.y), pitch (nose up
 * positive), roll (right wing down positive), from the path, the angle of attack, the bank and the upset.
 */
export function attitude(f, out = { yaw: 0, pitch: 0, roll: 0 }) {
  const sp = hypot(f.v[0], f.v[2])
  out.yaw = atan2(f.v[0], f.v[2])
  const gamma = atan2(f.v[1], max(sp, 1e-6))
  out.pitch = gamma + f.alpha * cos(f.bank) + f.upset[1] + (f.trim ?? 0)
  out.roll = f.bank + f.upset[0]
  return out
}

/** The speed below which level flight needs more than CL max at no flapping (m/s). */
export function stallSpeed(wing = SQUIBB_WING) {
  return sqrt((2 * wing.mass * G) / (wing.rho * wing.area * wing.clMax))
}

/** The tightest level turn's radius at a speed (m): CL max at the bank that holds the height. */
export function turnRadius(speed, wing = SQUIBB_WING) {
  const q = 0.5 * wing.rho * wing.area * speed * speed
  const L = min(q * wing.clMax, 4 * wing.mass * G)
  const cosB = clamp((wing.mass * G) / L, 0, 1)
  const horizontal = L * sqrt(1 - cosB * cosB)
  return horizontal > 0 ? (wing.mass * speed * speed) / horizontal : Infinity
}

