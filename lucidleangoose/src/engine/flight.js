// The shared flight system of every world (Earth #moglob from the street to orbit, Earth -1, Titan, studio worlds):
// a path planned once (position over time) and a gaze (where the camera looks) as a separate layer. No DOM, no
// three.js: positions are arrays of metres in the world's frame. The runtime that drives a camera with them is
// flight-run.js; the WebMCP tools are in webmcp-world.js (go_to, fly_to, get_flight, gaze_flight, stop_flight).
// Design, measured limits and reasons: docs/flight-20261215.md; lessons: skills/flight/SKILL.md.
// Tests: tests/flight.test.js.
//
// The path. The eye's track over the ground and its height are planned together as a geodesic of the hyperbolic
// half-plane metric ds^2 = (c^2 dx^2 + dh^2) / h^2 (x: distance over the ground, h: height): a circle arc centred on
// the ground line (van Wijk and Nuij 2003, "smooth and efficient zooming and panning"). It rises for a long hop and
// comes down gently, and from the street to orbit it climbs first and turns at height. c sets how high a hop goes
// (the style): arc 1 (about half the distance), scenic 0.5, low 0.12, direct nearly 0. Waypoints are nodes; the
// corners are rounded by a Gaussian along the path. The eye keeps a clearance over the ground and the buildings
// (raised smoothly, never at the two ends). Timing: a cruise at constant perceived speed with smootherstep ramps,
// measured in heights per second (|v| / h above the ground), so the same rule fits a 500 m hop and a flight to
// orbit. The duration is lengthened until measured maxima of speed, acceleration and jerk (relative to h, at 60 Hz)
// are inside the limits.
//
// The gaze. A world-space direction follower (an angular velocity vector with a limit on angular speed and angular
// acceleration; the camera's up stays the local up, so no roll) follows a desired direction, built in yaw and pitch
// under the view centre: the goal track a little ahead of the eye (it leads the path), with
// glances at notable things near the route (scenic: Drift's camera assist picker, src/expedition/assist.js), named
// sights, an agent's gaze target, or the person's own drag (free look). In the last part of the flight the gaze
// goes back to the goal (a 1 s blend); the final pose is exact.

export const FLIGHT = Object.freeze({
  // the path, in heights per second (|v| / h, h the eye's height above the ground, at least H_FLOOR)
  V_REL: 2.2, // speed limit
  A_REL: 2.0, // acceleration limit, per s^2
  J_REL: 12.0, // jerk limit, per s^3
  V_PACE: 1.5, // the default cruise ("subtly scenic"); a duration or speed given by the caller may go to V_REL
  H_FLOOR: 2, // metres: below this height the relative measure uses 2 m
  RAMP_S: 1.6, // the shortest ramp up or down
  RAMP_FRAC: 0.15, // and a ramp is at least this share of the flight
  CLEAR_M: 30, // clearance over the ground in the middle of a route
  CLEAR_LOW_M: 15,
  BUILDING_M: 25, // clearance over a building top
  T_MIN: 1, // seconds
  T_MAX: 600,
  // the gaze
  W_MAX: (24 * Math.PI) / 180, // rad/s, angular speed (moglob-guide: about 20 degrees a second for a person)
  AL_MAX: (40 * Math.PI) / 180, // rad/s^2, angular acceleration
  CRUISE_PITCH: (-38 * Math.PI) / 180, // a hop's look in the middle: 38 degrees down (or steeper if the ends are)
  PACE_K: 0.9, // the local pace keeps the path's acceleration and jerk under this share of the limits
  PACE_W: 1, // and the look's turn under this share of the gaze's angular speed
  LEAD_S: 1, // the goal track looks this far ahead (the view turns into a turn before the path makes it: Land and Lee 1994)
  SETTLE_S: 1.0, // in the last SETTLE_S the gaze takes out what is left to land exactly on the goal
  SETTLE_RES: (3 * Math.PI) / 180, // what is left for the settle at most (smootherstep over 1 s: 5.6 deg/s, 17 deg/s^2 at most)
  END_S: 1.6, // the gaze settles on the goal in the last END_S seconds (or a third of a short flight)
  GLANCE_S: 3.4, // a glance at a sight lasts this
  GLANCE_GAP_S: 4.5, // and the next starts no sooner than this after
  GLANCE_MAX: (20 * Math.PI) / 180, // a glance turns at most this far from the goal track
  GLANCE_PITCH: (12 * Math.PI) / 180,
  STYLE_C: { arc: 1, scenic: 0.5, low: 0.12, direct: 0.02 },
})

// ---------- small vector helpers (arrays)
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const unit = (a, f = [0, 0, -1]) => {
  const l = len(a)
  return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : f.slice()
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, f) => a + (b - a) * f
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const smootherstep = (x) => {
  const t = clamp(x, 0, 1)
  return t * t * t * (t * (t * 6 - 15) + 10)
}
function slerp(a, b, f) {
  const c = clamp(dot(a, b), -1, 1)
  const w = Math.acos(c)
  if (w < 1e-9) return a.slice()
  const s = Math.sin(w)
  return unit(add(mul(a, Math.sin((1 - f) * w) / s), mul(b, Math.sin(f * w) / s)))
}
export const vec = { add, sub, mul, dot, len, unit, cross, slerp }

// ---------- frames: how a world's positions split into a point over the ground and a height
/**
 * A flat world: y up, ground(x, z) the ground's y (metres) where known. `top(x, z)`: the top of a building there
 * (metres) or null.
 */
export function flatFrame({ ground = null, top = null, base = 0 } = {}) {
  return {
    kind: 'flat',
    split: (p) => ({ u: [p[0], 0, p[2]], h: p[1] }),
    join: (u, h) => [u[0], h, u[2]],
    dist: (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
    along: (a, b, f) => [lerp(a[0], b[0], f), 0, lerp(a[2], b[2], f)],
    ground: (u) => {
      const g = ground?.(u[0], u[2])
      return Number.isFinite(g) ? g : base
    },
    top: (u) => {
      const t = top?.(u[0], u[2])
      return Number.isFinite(t) ? t : null
    },
    basis: () => ({ east: [1, 0, 0], north: [0, 0, -1], up: [0, 1, 0] }),
  }
}

/**
 * A body (Earth, Earth -1, Titan) from a globe frame (geo-frame.js globeFrame; positions in metres): the point
 * over the ground is the unit direction from the body's centre, the height is altitude(p) (metres above the
 * ellipsoid less the frame zero). ground(u, p): the ground's height there, or null (sea level, 0).
 */
export function globeFlightFrame(G, { ground = null, top = null } = {}) {
  const C = G.centre
  const R = G.radius
  // the distance from the centre of the surface (height 0) in direction u: two Newton steps on altitude()
  const rho0 = (u) => {
    let r = R
    for (let k = 0; k < 3; k++) r -= G.altitude(add(C, mul(u, r)))
    return r
  }
  return {
    kind: 'globe',
    centre: C,
    radius: R,
    split: (p) => ({ u: unit(sub(p, C)), h: G.altitude(p) }),
    join: (u, h) => add(C, mul(u, rho0(u) + h)),
    dist: (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) * R,
    along: (a, b, f) => slerp(a, b, f),
    ground: (u) => {
      const g = ground?.(u)
      return Number.isFinite(g) ? Math.max(g, -500) : 0
    },
    top: (u) => {
      const t = top?.(u)
      return Number.isFinite(t) ? t : null
    },
    basis: (p) => {
      const t = G.tangent(p)
      return { east: t.east, north: t.north, up: t.up }
    },
  }
}

// ---------- the path
/** The hyperbolic arc (in scaled x = c * distance, and h) between (a, ha) and (b, hb), as points sampled evenly in
 *  hyperbolic length: [{ x, h }] (x unscaled). n samples. */
function arcSamples(a, ha, b, hb, c, n) {
  const A = a * c,
    B = b * c
  const out = []
  if (Math.abs(B - A) < 1e-4 * Math.max(ha, hb, 1)) {
    for (let i = 0; i <= n; i++) out.push({ x: lerp(a, b, i / n), h: Math.exp(lerp(Math.log(ha), Math.log(hb), i / n)) })
    return out
  }
  const xc = (B * B - A * A + hb * hb - ha * ha) / (2 * (B - A))
  const R = Math.hypot(A - xc, ha)
  const th = (X, h) => Math.atan2(h, X - xc)
  const t0 = th(A, ha),
    t1 = th(B, hb)
  const s0 = Math.log(Math.tan(t0 / 2)),
    s1 = Math.log(Math.tan(t1 / 2))
  for (let i = 0; i <= n; i++) {
    const t = 2 * Math.atan(Math.exp(lerp(s0, s1, i / n)))
    out.push({ x: (xc + R * Math.cos(t)) / c, h: R * Math.sin(t) })
  }
  out[0] = { x: a, h: ha }
  out[n] = { x: b, h: hb }
  return out
}
const hypLength = (a, ha, b, hb, c) => {
  // the length of the arc (in e-folds), for the sample count
  const A = a * c,
    B = b * c
  if (Math.abs(B - A) < 1e-4 * Math.max(ha, hb, 1)) return Math.abs(Math.log(hb / ha))
  const xc = (B * B - A * A + hb * hb - ha * ha) / (2 * (B - A))
  const t0 = Math.atan2(ha, A - xc),
    t1 = Math.atan2(hb, B - xc)
  return Math.abs(Math.log(Math.tan(t1 / 2) / Math.tan(t0 / 2)))
}

/**
 * Plan a flight. Positions in metres in the world's frame.
 *   frame      flatFrame() or globeFlightFrame()
 *   from, to   { eye, target }
 *   via        [{ point (metres, the eye passes over it), h (height of the eye there, optional) }]
 *   style      'scenic' (default), 'arc', 'low', 'direct'
 *   duration_s requested length (lengthened when it breaks the limits), or null: the default pace
 *   speed_m_s  a requested average speed over the ground (sets the duration), or null
 *   max_h      the highest the eye may go (metres), or Infinity
 *   clearance_m
 * Returns the plan: { T, S, eyeAt(t), centreAt(t), heightAt(p), scaleAt(t), sigmaAt(t), measure(), lengthened, ... }.
 */
export function planFlight({ frame, from, to, via = [], style = 'scenic', duration_s = null, speed_m_s = null, max_h = Infinity, clearance_m = null, limits = {} }) {
  const L = { ...FLIGHT, ...limits }
  const c = L.STYLE_C[style] ?? L.STYLE_C.scenic
  const F = frame
  const t0 = globalThis.performance?.now?.() ?? Date.now()
  // The view centre (the looked-at point) and the range (eye to centre) are planned together, as van Wijk and Nuij
  // do: a geodesic of the half-plane (c x, r), x the centre's way over the ground. The eye is the centre less the
  // look direction times the range; the look's heading and pitch go from the start's to the end's (on a long hop
  // the heading turns toward the way of travel in between). So at each end the eye moves along its line of sight
  // (the target stays in the middle while the view backs off or comes in), and the eye's path has no corners.
  const ground = (u) => F.ground(u)
  const R2 = (a, b) => len(sub(a, b))
  const look0 = unit(sub(from.target, from.eye)),
    look1 = unit(sub(to.target, to.eye))
  const cN = [{ p: from.target, r: Math.max(L.H_FLOOR, R2(from.eye, from.target)) }]
  for (const w of via) {
    const sp = F.split(w.point)
    const gh = ground(sp.u)
    const h = Number.isFinite(w.alt) ? gh + w.alt : Number.isFinite(w.h) ? w.h : gh + Math.max(L.CLEAR_M * 4, 120)
    cN.push({ p: F.join(sp.u, gh), r: Math.max(L.H_FLOOR, (h - gh) / Math.sin(0.6)) })
  }
  cN.push({ p: to.target, r: Math.max(L.H_FLOOR, R2(to.eye, to.target)) })
  for (const n of cN) Object.assign(n, F.split(n.p))
  const Dall = cN.slice(1).reduce((d, n, i) => d + F.dist(cN[i].u, n.u), 0)
  // the look's yaw and pitch at the two ends, in the basis under each end's centre
  const [y0, p0] = yawPitch(look0, F.basis(from.target)),
    [y1, p1] = yawPitch(look1, F.basis(to.target))
  // how much a long hop turns toward its way of travel: none for a hop shorter than e times the ranges
  const rMean = Math.sqrt(cN[0].r * cN[cN.length - 1].r)
  // (none either when an end's centre is high off the ground, such as Saturn: the look there is up, not down)
  const high = (n) => n.h > Math.max(1e4, n.r)
  const hopTurn = cN.length > 2 || high(cN[0]) || high(cN[cN.length - 1]) ? 0 : clamp((Math.log(Math.max(1, Dall / rMean)) - 1) / 2, 0, 1)
  const travelYaw = (cp, w) => {
    // the bearing of the leg's great circle at the centre (its tangent there: never undefined near the leg's end)
    if (!w.legD) return null
    const B = F.basis(cp)
    const e = 1e-3
    const ahead = sub(F.join(F.along(w.ua, w.ub, Math.min(1, w.f + e)), 0), F.join(F.along(w.ua, w.ub, Math.max(0, w.f - e)), 0))
    const flat = sub(ahead, mul(B.up, dot(ahead, B.up)))
    return len(flat) > 1e-9 ? Math.atan2(dot(flat, B.east), dot(flat, B.north)) : null
  }
  const lerpAngle = (a, b, f) => a + wrap(b - a) * f
  // first the centres and ranges of all legs, then the look: it turns where the range is large (high up, the view
  // wide), little where the range is small (near the ends: the eye would swing round a near target)
  const raw = [] // { centre, r, B }
  for (let i = 0; i + 1 < cN.length; i++) {
    const A = cN[i],
      B = cN[i + 1]
    const D = F.dist(A.u, B.u)
    const n = clamp(Math.ceil(hypLength(0, A.r, D, B.r, c) * 48), 24, 1200)
    const arc = arcSamples(0, A.r, D, B.r, c, n)
    for (let k = i === 0 ? 0 : 1; k < arc.length; k++) {
      const f = D > 0 ? clamp(arc[k].x / D, 0, 1) : k / n
      const u = F.along(A.u, B.u, f)
      // the centre's height: linear near the ground, in log beyond (a centre far out, such as Saturn's)
      const ha = A.h,
        hb = B.h
      const fk = smootherstep(k / n) // (in log, by the arc's own steps: by f it would leap in the last few samples)
      const hc = Math.abs(hb - ha) < 1e4 ? lerp(ha, hb, f) : Math.exp(lerp(Math.log(Math.max(ha, 0) + 1e3), Math.log(Math.max(hb, 0) + 1e3), fk)) - 1e3 + (Math.min(ha, 0) * (1 - fk) + Math.min(hb, 0) * fk)
      const first = i === 0 && k === 0,
        last = i === cN.length - 2 && k === arc.length - 1
      const centre = last ? to.target.slice() : first ? from.target.slice() : F.join(u, hc)
      raw.push({ centre, r: first ? cN[0].r : last ? cN[cN.length - 1].r : Math.min(arc[k].h, max_h), ua: A.u, ub: B.u, f, legD: D, first, last })
    }
  }
  // q: the share of the turn done, by the range (log steps weighted by the range)
  const q = [0]
  for (let k = 1; k < raw.length; k++) {
    const dl = Math.abs(Math.log(raw[k].r / raw[k - 1].r)) + F.dist(F.split(raw[k].centre).u, F.split(raw[k - 1].centre).u) / Math.max(raw[k].r, raw[k - 1].r)
    q.push(q[k - 1] + dl * Math.sqrt(raw[k].r * raw[k - 1].r))
  }
  const qT = q[q.length - 1] || 1
  // the turn toward the travel bearing: the difference from the base yaw keeps its side (a difference that crosses
  // 180 degrees is unwrapped), and is smoothed along the turn so that the bearing's change at a waypoint (one leg's
  // great circle to the next) has no corner
  const gs = raw.map((w, k) => q[k] / qT)
  const base = gs.map((g) => lerpAngle(y0, y1, smootherstep(g)))
  let diff = null
  if (hopTurn > 0) {
    let prev = null
    diff = raw.map((w, k) => {
      const ty = travelYaw(w.centre, w)
      if (ty == null) return prev ?? 0
      let d = wrap(ty - base[k])
      if (prev != null) d += 2 * Math.PI * Math.round((prev - d) / (2 * Math.PI))
      return (prev = d)
    })
    if (cN.length > 2) diff = smoothAlong1(diff, gs, 0.1)
  }
  const samples = raw.map((w, k) => {
    const g = gs[k]
    let yaw = base[k]
    if (diff) yaw += diff[k] * hopTurn * Math.sin(Math.PI * g) ** 2
    // a hop looks further down in the middle (the eye rides higher over what it passes)
    let pitch = lerp(p0, p1, smootherstep(g))
    if (hopTurn > 0) pitch = lerp(pitch, Math.min(pitch, L.CRUISE_PITCH), hopTurn * Math.sin(Math.PI * g) ** 2)
    const look = fromYawPitch(yaw, pitch, F.basis(w.centre))
    const eye = w.first ? from.eye.slice() : w.last ? to.eye.slice() : sub(w.centre, mul(look, w.r))
    return { eye, centre: w.centre }
  })
  // positions, then round the corners at waypoints (a Gaussian along the path; the ends stay)
  let P = samples.map((q) => q.eye)
  let Cp = samples.map((q) => q.centre)
  const hAbove = (p) => {
    const sp = F.split(p)
    return Math.hypot(L.H_FLOOR, Math.max(0, sp.h - ground(sp.u)))
  }
  // The scale motion is measured against: the eye's height above the ground and half its distance to the view
  // centre, together (zooming out at a shallow angle, the view is of the centre, not of the ground below).
  // (Smooth in both, so that the speed the time law gives has no kinks: hypot, not max.)
  const scaleOf = (p, centre) => (centre ? Math.hypot(hAbove(p), 0.5 * len(sub(p, centre))) : hAbove(p))
  const cumS = (pts) => {
    const S = [0]
    for (let i = 1; i < pts.length; i++) {
      const m = mul(add(pts[i], pts[i - 1]), 0.5)
      const cm = mul(add(Cp[i], Cp[i - 1]), 0.5)
      S.push(S[i - 1] + len(sub(pts[i], pts[i - 1])) / scaleOf(m, cm))
    }
    return S
  }
  if (cN.length > 2) {
    const S0 = cumS(P)
    P = smoothAlong(P, S0, 0.3)
    Cp = smoothAlong(Cp, S0, 0.3)
  }
  // clearance: the eye keeps CLEAR over the ground (and BUILDING over a building's top) away from the ends
  const clear = clearance_m ?? (style === 'low' || style === 'direct' ? L.CLEAR_LOW_M : L.CLEAR_M)
  let S = cumS(P)
  const Stot = S[S.length - 1]
  const deficit = P.map((p, i) => {
    const sp = F.split(p)
    const g = ground(sp.u)
    const top = F.top(sp.u)
    const need = Math.max(g + clear, top != null ? top + L.BUILDING_M : -Infinity)
    // near the two ends the planned poses rule: the need fades out within ~1.2 e-folds of each end
    const end = Math.min(S[i], Stot - S[i])
    const fade = smootherstep(end / 1.2)
    const h = sp.h - g
    const want = need - g
    if (!(want > h) || fade <= 0) return 0
    return Math.log(Math.max(want, 1e-3) / Math.max(h, L.H_FLOOR)) * fade
  })
  const raised = deficit.some((d) => d > 1e-4)
  if (raised) {
    // a smooth lift: the deficit widened (dilate) then blurred, so it covers the deficit and has no corners
    const lift = smoothAlong1(dilate(deficit, S, 1), S, 0.5)
    P = P.map((p, i) => {
      const sp = F.split(p)
      const g = ground(sp.u)
      const end = Math.min(S[i], Stot - S[i])
      const k = lift[i] * smootherstep(end / 1.2)
      return k > 0 ? F.join(sp.u, g + (sp.h - g) * Math.exp(k)) : p
    })
    S = cumS(P)
  }
  P[0] = from.eye.slice()
  P[P.length - 1] = to.eye.slice()
  S = cumS(P)
  const total = S[S.length - 1] || 1e-9
  let Gtot = 0
  for (let i = 1; i < P.length; i++) Gtot += F.dist(F.split(P[i - 1]).u, F.split(P[i]).u)
  const ground_m = Gtot
  const apex = Math.max(...P.map((p) => F.split(p).h))

  // positions along the path: a natural cubic spline over the samples, by S. C2 (the curvature is continuous):
  // a C1 curve (Catmull-Rom) jumps in curvature at each sample, and a jump of curvature is a spike of jerk that a
  // longer flight cannot remove (it shrinks only as the speed squared)
  const curve = (P) => spline(S, P)
  const eyeCurve = curve(P),
    centreCurve = curve(Cp)
  const at = (s, c = eyeCurve) => c(Math.min(total, Math.max(0, s)))
  // The look the gaze follows: from the eye to the planned view centre. Toward an end far off the ground (Saturn
  // from Titan) it turns to the end's target as the eye climbs (from a thousandth of that height to 4 %): the centre
  // between is empty space, and a view of it is black.
  const endN = cN[cN.length - 1]
  const hEnd = high(endN) ? endN.h : 0
  // On a flight with waypoints the look turns toward the way the eye travels (in the gaze only: a turn of the
  // planned look would swing the eye round each waypoint). The bearing of the eye's track, unwrapped and smoothed
  // along S, is mixed in by a weight that is 0 at the ends and full from 30 % to 70 % of the way (as a long hop's turn: by e
  // times the ranges).
  const viaTurn = cN.length > 2 ? clamp((Math.log(Math.max(1, Dall / rMean)) - 1) / 2, 0, 1) : 0
  let travelAt = null
  if (viaTurn > 0) {
    const n = 400
    const ds = total / n
    const tr = []
    let prev = null
    for (let i = 0; i <= n; i++) {
      const sv = i * ds
      const e = at(sv)
      const B = F.basis(e)
      const [ly] = yawPitch(unit(sub(at(sv, centreCurve), e)), B)
      const v = sub(at(sv + ds), at(sv - ds))
      const flat = sub(v, mul(B.up, dot(v, B.up)))
      let d = len(flat) > 1e-9 ? wrap(Math.atan2(dot(flat, B.east), dot(flat, B.north)) - ly) : (prev ?? 0)
      if (prev != null) d += 2 * Math.PI * Math.round((prev - d) / (2 * Math.PI))
      tr.push((prev = d))
    }
    const grid = tr.map((_, i) => i * ds)
    const sm = smoothAlong1(tr, grid, Math.max(0.4, total / 20))
    travelAt = (sv) => {
      const x = clamp(sv / ds, 0, n)
      const i = Math.min(n - 1, Math.floor(x))
      const f = sv / total
      return lerp(sm[i], sm[i + 1], x - i) * viaTurn * smootherstep(f / 0.3) * smootherstep((1 - f) / 0.3)
    }
  }
  const lookAtS = (s, e = at(s)) => {
    let d = unit(sub(at(s, centreCurve), e))
    if (travelAt) {
      const B = F.basis(e)
      const [ly, lp] = yawPitch(d, B)
      d = fromYawPitch(ly + travelAt(s), lp, B)
    }
    if (hEnd > 0) {
      const w = smootherstep(Math.log(hAbove(e) / (hEnd * 1e-3)) / Math.log(40))
      if (w > 0) d = slerp(d, unit(sub(to.target, e)), w)
    }
    return d
  }

  // ---- timing. The pace is local: along the path (S, in scales) the cruise is V_PACE, slower where the path
  // curves (acceleration and jerk relative to the scale) or where the look turns (the gaze's angular speed), so that
  // one sharp part does not slow the whole flight. m(S) <= 1 is that slow-down, smoothed (eroded, then blurred);
  // the time law runs a cruise with smootherstep ramps in P = integral of dS / m, and S(P) is a C2 spline.
  const NG = clamp(Math.ceil(total * 40), 160, 2400)
  const hS = total / NG
  const Sg = [],
    Eg = [],
    Lg = []
  for (let i = -2; i <= NG + 2; i++) {
    const sv = i * hS
    Sg.push(sv)
    Eg.push(at(sv))
  }
  for (let i = 0; i <= NG; i++) Lg.push(lookAtS(i * hS, Eg[i + 2]))
  const mRaw = []
  for (let i = 0; i <= NG; i++) {
    // (the stencils stay inside the path: past its ends the samples repeat the end)
    const k = clamp(i, 2, NG - 2) + 2
    const sc = scaleOf(Eg[k], at((k - 2) * hS, centreCurve))
    const a2 = len(sub(add(Eg[k + 1], Eg[k - 1]), mul(Eg[k], 2))) / (hS * hS) / sc
    const j3 = len(add(sub(Eg[k + 2], mul(Eg[k + 1], 2)), sub(mul(Eg[k - 1], 2), Eg[k - 2]))) / (2 * hS * hS * hS) / sc
    const om = angleBetween(Lg[Math.max(0, i - 1)], Lg[Math.min(NG, i + 1)]) / ((Math.min(NG, i + 1) - Math.max(0, i - 1)) * hS)
    let u = L.V_PACE
    if (a2 > 1e-9) u = Math.min(u, Math.sqrt((L.PACE_K * L.A_REL) / a2))
    if (j3 > 1e-9) u = Math.min(u, Math.cbrt((L.PACE_K * L.J_REL) / j3))
    if (om > 1e-9) u = Math.min(u, (L.PACE_W * L.W_MAX) / om)
    mRaw.push(clamp(u / L.V_PACE, 0.02, 1))
  }
  const Sgrid = mRaw.map((_, i) => i * hS)
  // the speed changes along S within the acceleration too: d(u^2)/dS = 2 du/dt, so (m V)^2 changes at most
  // 2 PACE_K A_REL per scale (a pass each way), then a blur for the jerk
  const m2 = erode(mRaw, Sgrid, 0.3).map((v) => v * v)
  const dm2 = (2 * 0.5 * L.PACE_K * L.A_REL * hS) / (L.V_PACE * L.V_PACE)
  for (let i = 1; i <= NG; i++) m2[i] = Math.min(m2[i], m2[i - 1] + dm2)
  for (let i = NG - 1; i >= 0; i--) m2[i] = Math.min(m2[i], m2[i + 1] + dm2)
  const mS = smoothAlong1(m2.map(Math.sqrt), Sgrid, 0.3).map((v) => clamp(v, 0.02, 1))
  const Pg = [0]
  for (let i = 1; i <= NG; i++) Pg.push(Pg[i - 1] + (hS * (1 / mS[i] + 1 / mS[i - 1])) / 2)
  const Ptot = Pg[NG]
  const sOfP = spline(
    Pg,
    Sgrid.map((v) => [v, 0, 0]),
  )
  const rampOf = (T) => Math.min(T / 2, Math.max(L.RAMP_S, L.RAMP_FRAC * T))
  const law = (T) => {
    const Tr = rampOf(T)
    const Vc = Ptot / (T - Tr)
    const R = (x) => x * x * x * x * (x * (x - 3) + 2.5) // integral of smootherstep from 0 to x
    const p = (t) => {
      if (t <= 0) return 0
      if (t >= T) return Ptot
      if (t < Tr) return Vc * Tr * R(t / Tr)
      if (t > T - Tr) return Ptot - Vc * Tr * R((T - t) / Tr)
      return Vc * (Tr / 2 + (t - Tr))
    }
    return (t) => (t <= 0 ? 0 : t >= T ? total : clamp(sOfP(p(t))[0], 0, total))
  }
  // the default: the cruise at V_PACE; the analytic limits of the law: v = Vc, a = 1.875 Vc / Tr, j = 5.77 Vc / Tr^2
  const fits = (T, V) => {
    const Tr = rampOf(T)
    const Vc = Ptot / (T - Tr)
    return Vc <= V && (1.875 * Vc) / Tr <= L.A_REL * 0.85 && (5.774 * Vc) / (Tr * Tr) <= L.J_REL * 0.85
  }
  const shortest = (V) => {
    let lo = L.T_MIN,
      hi = L.T_MAX
    if (!fits(hi, V)) return hi
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2
      if (fits(m, V)) hi = m
      else lo = m
    }
    return hi
  }
  const tMin = shortest(L.V_REL)
  let T
  let asked = null
  if (Number.isFinite(duration_s)) asked = duration_s
  else if (Number.isFinite(speed_m_s) && speed_m_s > 0) asked = ground_m / speed_m_s
  T = asked != null ? Math.max(asked, tMin) : Math.max(shortest(L.V_PACE), 2)
  let sOf = law(T)
  const T0 = T
  const plan = {
    frame: F,
    style,
    from,
    to,
    nodes: cN.length, 
    samples: P.length,
    get T() {
      return T
    },
    S: total,
    ground_m,
    apex_h: apex,
    raised,
    tMin,
    get T0() {
      return T0
    },
    Ptot,
    asked,
    get lengthened() {
      return asked != null && T > asked + 1e-6
    },
    sigmaAt: (t) => sOf(t) / total,
    /** The view centre the path is planned round (the eye looks at it unless the gaze turns elsewhere). */
    centreAt: (t) => at(sOf(t), centreCurve),
    /** The direction the gaze's goal track follows at t (unit): toward the view centre, or a far end. */
    lookAt: (t) => lookAtS(sOf(t)),
    eyeAt: (t) => at(sOf(t)),
    heightAt: (p) => hAbove(p),
    /** The scale of motion at t: hypot(height above the ground, half the distance to the view centre), metres. */
    scaleAt: (t, p = at(sOf(t))) => scaleOf(p, at(sOf(t), centreCurve)),
    limits: L,
    /** Measured maxima at `hz` (default 60): relative speed, acceleration and jerk, and absolute ones in m/s... */
    measure: (hz = 60) => measurePath(plan, hz),
    planMs: 0,
  }
  // lengthen until the measured maxima are inside the limits (the analytic law ignores curvature and dh/dt)
  for (let k = 0; k < 4; k++) {
    const m = measurePath(plan, 60)
    const f = Math.max(1, m.v_rel / L.V_REL, Math.sqrt(m.a_rel / L.A_REL), Math.cbrt(m.j_rel / L.J_REL))
    if (f <= 1.0005) break
    T = Math.min(L.T_MAX, T * f * 1.01)
    sOf = law(T)
  }
  // the gaze toward the goal turns within its own limits, so a short flight may leave it behind the goal at the end
  // (the last SETTLE_S would then turn fast): lengthen until it is on the goal (within 1 degree) before that
  for (let k = 0; k < 12; k++) {
    const g = createGaze(plan, { mode: 'goal' })
    const dt = 1 / 30
    for (let t = 0; t <= T + 1e-9; t += dt) g.step(t, t === 0 ? 0 : dt, plan.eyeAt(t))
    const res = g.stats.residual ?? 0
    const w = g.stats.settle_w ?? 0
    plan.gazeCheck = { residual_deg: (res * 180) / Math.PI, settle_w_deg_s: (w * 180) / Math.PI, T }
    // on the goal within 1 degree, and turning at most 6 degrees a second, when the settle starts
    if ((res < L.SETTLE_RES && w < (6 * Math.PI) / 180) || T >= L.T_MAX) break
    T = Math.min(L.T_MAX, T + Math.max(0.5, (1.3 * res) / L.W_MAX, (0.5 * w) / L.AL_MAX, res > 0.05 ? 0.1 * T : 0))
    sOf = law(T)
  }
  plan.planMs = (globalThis.performance?.now?.() ?? Date.now()) - t0
  return plan
}

/** A natural cubic spline through points P at knots S (increasing): s -> point. The ends' second derivative is 0. */
function spline(S, P) {
  const n = P.length
  if (n < 3) return (s) => (n === 1 ? P[0].slice() : P[0].map((v, k) => lerp(v, P[1][k], clamp(s / Math.max(1e-12, S[1]), 0, 1))))
  const h = []
  for (let i = 0; i < n - 1; i++) h.push(Math.max(1e-12, S[i + 1] - S[i]))
  // the tridiagonal system for the second derivatives M (Thomas algorithm), three coordinates at once
  const M = P.map(() => [0, 0, 0])
  const c = new Float64Array(n),
    d = P.map(() => [0, 0, 0])
  for (let i = 1; i < n - 1; i++) {
    const a = h[i - 1],
      b = 2 * (h[i - 1] + h[i]),
      cc = h[i]
    const r = [0, 1, 2].map((k) => 6 * ((P[i + 1][k] - P[i][k]) / h[i] - (P[i][k] - P[i - 1][k]) / h[i - 1]))
    const m = b - a * c[i - 1]
    c[i] = cc / m
    d[i] = r.map((v, k) => (v - a * d[i - 1][k]) / m)
  }
  for (let i = n - 2; i >= 1; i--) M[i] = d[i].map((v, k) => v - c[i] * M[i + 1][k])
  return (s) => {
    let lo = 0,
      hi = n - 1
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (S[m] <= s) lo = m
      else hi = m
    }
    const i = lo,
      H = h[i]
    const A = (S[i + 1] - s) / H,
      B = 1 - A
    const A3 = ((A * A * A - A) * H * H) / 6,
      B3 = ((B * B * B - B) * H * H) / 6
    return [0, 1, 2].map((k) => A * P[i][k] + B * P[i + 1][k] + A3 * M[i][k] + B3 * M[i + 1][k])
  }
}

/** Gaussian smoothing of points along S (sigma in S units). Past each end the path is mirrored through the end
 *  point (p(-s) = 2 p(0) - p(s)), so the ends stay where they are and a straight leg at an end stays straight. */
function smoothAlong(P, S, sigma) {
  const n = P.length,
    tot = S[n - 1]
  const out = P.map((p) => p.slice())
  const A = P[0],
    Z = P[n - 1]
  for (let i = 1; i < n - 1; i++) {
    let w = 0
    const acc = [0, 0, 0]
    // each sample weighs by the stretch of path it stands for (samples are not evenly spaced: a plain average
    // leans toward the denser side and leaves a kink where the spacing changes)
    let ds = 0
    const take = (s, p) => {
      const k = Math.exp(-0.5 * ((s - S[i]) / sigma) ** 2) * ds
      w += k
      acc[0] += p[0] * k
      acc[1] += p[1] * k
      acc[2] += p[2] * k
    }
    for (let j = 0; j < n; j++) {
      ds = Math.max(1e-9, (S[Math.min(n - 1, j + 1)] - S[Math.max(0, j - 1)]) / 2)
      const d = Math.abs(S[j] - S[i])
      if (d < 3 * sigma) take(S[j], P[j])
      // the mirrored samples past the start and past the end
      if (S[j] + S[i] < 3 * sigma && j > 0) take(-S[j], [2 * A[0] - P[j][0], 2 * A[1] - P[j][1], 2 * A[2] - P[j][2]])
      if (2 * tot - S[j] - S[i] < 3 * sigma && j < n - 1)
        take(2 * tot - S[j], [2 * Z[0] - P[j][0], 2 * Z[1] - P[j][1], 2 * Z[2] - P[j][2]])
    }
    out[i] = mul(acc, 1 / w)
  }
  return out
}
function smoothAlong1(v, S, sigma) {
  return smoothAlong(
    v.map((x) => [x, 0, 0]),
    S,
    sigma,
  ).map((p) => p[0])
}
function erode(v, S, r) {
  return v.map((_, i) => {
    let m = v[i]
    for (let j = i; j >= 0 && S[i] - S[j] <= r; j--) m = Math.min(m, v[j])
    for (let j = i; j < v.length && S[j] - S[i] <= r; j++) m = Math.min(m, v[j])
    return m
  })
}
function dilate(v, S, r) {
  return v.map((_, i) => {
    let m = v[i]
    for (let j = i; j >= 0 && S[i] - S[j] <= r; j--) m = Math.max(m, v[j])
    for (let j = i; j < v.length && S[j] - S[i] <= r; j++) m = Math.max(m, v[j])
    return m
  })
}

/** Sample a path at `hz`: maxima of |v|/h, |a|/h, |j|/h (h above the ground) and of |v|, |a|, |j| in metres. */
export function measurePath(plan, hz = 60) {
  const dt = 1 / hz,
    T = plan.T
  const n = Math.max(4, Math.ceil(T / dt))
  const pts = []
  for (let i = -2; i <= n + 2; i++) pts.push(plan.eyeAt(clamp(i * dt, 0, T)))
  const out = { hz, v_rel: 0, a_rel: 0, j_rel: 0, v: 0, a: 0, j: 0, min_h: Infinity }
  for (let i = 2; i < pts.length - 2; i++) {
    const p = pts[i]
    out.min_h = Math.min(out.min_h, plan.heightAt(p))
    const h = plan.scaleAt(clamp((i - 2) * dt, 0, T), p)
    const v = mul(sub(pts[i + 1], pts[i - 1]), 1 / (2 * dt))
    const a = mul(sub(add(pts[i + 1], pts[i - 1]), mul(p, 2)), 1 / (dt * dt))
    const j = mul(add(sub(pts[i + 2], mul(pts[i + 1], 2)), sub(mul(pts[i - 1], 2), pts[i - 2])), 1 / (2 * dt * dt * dt))
    const lv = len(v),
      la = len(a),
      lj = len(j)
    out.v = Math.max(out.v, lv)
    out.a = Math.max(out.a, la)
    out.j = Math.max(out.j, lj)
    out.v_rel = Math.max(out.v_rel, lv / h)
    out.a_rel = Math.max(out.a_rel, la / h)
    out.j_rel = Math.max(out.j_rel, lj / h)
  }
  return out
}

// ---------- the gaze
/** Yaw (from north, clockwise) and pitch (up positive) of a direction in a basis. */
export function yawPitch(d, B) {
  const e = dot(d, B.east),
    n = dot(d, B.north),
    u = dot(d, B.up)
  return [Math.atan2(e, n), Math.atan2(u, Math.hypot(e, n))]
}
export function fromYawPitch(yaw, pitch, B) {
  const c = Math.cos(pitch)
  return unit(add(add(mul(B.north, Math.cos(yaw) * c), mul(B.east, Math.sin(yaw) * c)), mul(B.up, Math.sin(pitch))))
}
/** Angle (radians) between two unit directions. */
export const angleBetween = (a, b) => Math.acos(clamp(dot(unit(a), unit(b)), -1, 1))

/** A rate- and acceleration-limited follower of one angle: state { x, w }. */
function follow1(st, want, rate, dt, wMax, aMax) {
  const e = want - st.x
  // the speed that still stops at the goal with aMax, plus the goal's own rate (feed-forward)
  let wd = rate + Math.sign(e) * Math.min(wMax, Math.sqrt(2 * aMax * 0.9 * Math.abs(e)), Math.abs(e) * 4)
  wd = clamp(wd, -wMax, wMax)
  st.w += clamp(wd - st.w, -aMax * dt, aMax * dt)
  st.w = clamp(st.w, -wMax, wMax)
  st.x += st.w * dt
}

/** Rotate the unit vector d about the axis (unit) by angle (radians). */
function rotate(d, axis, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return unit(add(add(mul(d, c), mul(cross(axis, d), s)), mul(axis, dot(axis, d) * (1 - c))))
}

/**
 * A rate- and acceleration-limited follower of a direction on the view sphere, in world space (no basis, so no
 * singularity looking straight up or down, and the limits hold for the turn as the eye sees it). State
 * { d (unit), w (angular velocity vector, rad/s) }. ff: the goal's own angular velocity (feed-forward).
 */
function followDir(st, want, ff, dt, wMax, aMax) {
  const axis = cross(st.d, want)
  const sn = len(axis)
  const e = Math.atan2(sn, dot(st.d, want))
  const speed = e > 1e-9 ? Math.min(wMax, Math.sqrt(2 * aMax * 0.9 * e), e * 4) : 0
  let wd = add(ff, sn > 1e-12 ? mul(axis, speed / sn) : [0, 0, 0])
  const m = len(wd)
  if (m > wMax) wd = mul(wd, wMax / m)
  let g = sub(wd, st.w)
  const gl = len(g)
  if (gl > aMax * dt) g = mul(g, (aMax * dt) / gl)
  st.w = add(st.w, g)
  // only the part across the view turns it (a spin about the view axis would be roll)
  st.w = sub(st.w, mul(st.d, dot(st.w, st.d)))
  const n = len(st.w)
  if (n > wMax) st.w = mul(st.w, wMax / n)
  const wl = len(st.w)
  if (wl > 1e-12) st.d = rotate(st.d, mul(st.w, 1 / wl), wl * dt)
}

/**
 * The gaze over a plan. opts:
 *   mode       'scenic' (default), 'goal' (the goal track, leading the path), 'fixed' (the goal itself),
 *              'look' (look at `look`), 'free' (the person's drag holds)
 *   look       a point (metres) for mode 'look'
 *   sights     [{ point | dir, name, size_m, hold_s, at (0..1) }]: named things to look at en route
 *   subjects() [{ point | dir, name, size_m }]: notable things the scenic mode may glance at
 *   clear(a, b) true when b is in clear sight from a (optional)
 *   aspect     screen width / height (the third of the frame), default 0.46 (a phone upright)
 *   pitchLimits(eye) -> [min, max] radians the camera may take (the controls' polar limits), optional
 */
export function createGaze(plan, opts = {}) {
  const L = plan.limits
  const F = plan.frame
  let mode = opts.mode ?? 'scenic'
  let look = opts.look ?? null
  const T = () => plan.T
  const aspect = opts.aspect ?? 0.46
  const third = Math.atan((0.72 * aspect) / 3)
  const sights = (opts.sights ?? []).map((s) => ({ ...s, hold_s: s.hold_s ?? L.GLANCE_S, done: false }))
  // when along the path each sight is nearest (for sights without `at`)
  for (const s of sights) {
    if (s.at != null || !s.point) continue
    let best = Infinity,
      bt = 0
    for (let k = 0; k <= 64; k++) {
      const t = (k / 64) * T()
      const d = len(sub(plan.eyeAt(t), s.point))
      if (d < best) (best = d), (bt = t)
    }
    s.t = clamp(bt - s.hold_s / 2, 0.8, Math.max(0.8, T() - L.END_S - s.hold_s))
  }
  for (const s of sights) if (s.at != null) s.t = clamp(s.at, 0, 1) * T()
  const view = { d: null, w: [0, 0, 0] }
  const off = { yaw: { x: 0, w: 0 }, pitch: { x: 0, w: 0 }, held: false }
  let started = false
  let glance = null // { name, dir(eye) -> direction, until }
  let nextGlance = 1.2
  let pickT = 0
  let agent = null // { dir(eye), until, name }
  let lastWant = null
  const stats = { w_max: 0, al_max: 0, glances: [], residual: null, settle_w: null }
  let lastW = null
  const dirTo = (from, s) => (s.dir ? unit(s.dir) : unit(sub(s.point, from)))
  // the base direction: the planned view centre (it leads the eye a little: the eye trails behind it at the range)
  function goalDir(t, eye) {
    if (mode === 'fixed') return unit(sub(plan.to.target, eye))
    // the lead fades out over 2 LEAD_S before the settle (the end's goal is seen from the end's eye)
    const Ld = L.LEAD_S || 0
    const lead = Ld > 0 ? Ld * (1 - smootherstep((t - (T() - L.SETTLE_S - 2 * Ld)) / (2 * Ld))) : 0
    return plan.lookAt(Math.min(T(), t + lead))
  }
  // Drift's camera assist picker (assist.js assistPick): a subject ahead, big in the view, near the heading,
  // in clear sight; the one already chosen counts 1.6 times
  function pick(t, eye, ahead, h) {
    const list = opts.subjects?.() ?? []
    let best = null,
      bs = 0
    for (const o of list) {
      const d = o.dir ? 1e9 : len(sub(o.point, eye))
      if (!o.dir && (d < Math.max(70, 0.4 * h) || d > Math.max(1600, 60 * h))) continue
      const to = dirTo(eye, o)
      const al = dot(to, ahead)
      if (al < 0.8) continue
      const size = o.dir ? (o.size ?? 0.1) : (o.size_m ?? 40) / d
      let s = size * (al - 0.8) * 5
      if (glance && glance.name === o.name) s *= 1.6
      if (s > bs) {
        if (!o.dir && opts.clear && !opts.clear(eye, o.point)) continue
        bs = s
        best = o
      }
    }
    return bs > 0.02 ? best : null
  }
  // the direction the gaze wants at t
  function want(t, eye, B) {
    const tEnd = Math.min(L.END_S, T() / 3)
    const g = goalDir(t, eye)
    let d = g
    const late = t > T() - tEnd - 1.2
    if (late && glance) {
      // the end: back on the goal, the glance is over
      if (glance.at) glance.at.done = true
      glance = null
    }
    if (agent && t < agent.until && !late) d = agent.dir(eye)
    else if (mode === 'look' && look && !late) d = unit(sub(look, eye))
    else if (!late && (mode === 'scenic' || sights.length)) {
      // a named sight at its time, else (scenic) a glance at a subject now and then
      const s = sights.find((x) => !x.done && t >= x.t && t < x.t + x.hold_s)
      if (s) {
        if (!glance || glance.name !== s.name) stats.glances.push({ name: s.name ?? 'sight', t: Math.round(t * 10) / 10 })
        glance = { name: s.name ?? 'sight', at: s, until: s.t + s.hold_s }
      } else if (glance && t >= glance.until) {
        if (glance.at) glance.at.done = true
        glance = null
        nextGlance = t + L.GLANCE_GAP_S
      }
      if (!glance && mode === 'scenic' && t >= nextGlance && t < T() - tEnd - L.GLANCE_S - 1 && t >= pickT) {
        pickT = t + 0.5
        const h = plan.heightAt(eye)
        const ahead = unit(add(g, mul(B.up, -dot(g, B.up))), g)
        const o = pick(t, eye, ahead, h)
        if (o) {
          glance = { name: o.name, at: { ...o, size: o.size }, until: t + L.GLANCE_S, scenic: true }
          stats.glances.push({ name: o.name, t: Math.round(t * 10) / 10 })
        }
      }
      if (glance) {
        // toward the subject, on the third of the frame on its side, at most GLANCE_MAX from the goal track
        const to = dirTo(eye, glance.at)
        const [gy, gp] = yawPitch(g, B)
        const [sy, sp] = yawPitch(to, B)
        let dy = wrap(sy - gy)
        dy = Math.sign(dy) * clamp(Math.abs(dy) - (glance.scenic ? third : 0), 0, L.GLANCE_MAX)
        const dp = clamp(sp - gp, -L.GLANCE_PITCH, L.GLANCE_PITCH)
        d = fromYawPitch(gy + dy, gp + dp, B)
      }
    }
    return d
  }
  return {
    get mode() {
      return mode
    },
    get glance() {
      return glance ? glance.name : agent && agent.until > 0 ? agent.name : null
    },
    stats,
    /** Set the mode (scenic, goal, fixed, look, free), with `look` for 'look'. */
    setMode(m, point = null) {
      mode = m
      if (point) look = point
    },
    /** An agent's gaze target mid-flight: a point or a direction for hold_s seconds (null releases). */
    setTarget(target, hold_s = 5, name = 'agent', now = 0) {
      if (!target) agent = null
      else agent = { dir: (eye) => (target.dir ? unit(target.dir) : unit(sub(target.point, eye))), until: now + hold_s, name }
    },
    /** The person drags: yaw and pitch offsets (radians) on top of the gaze, the path unchanged. */
    look(dyaw, dpitch) {
      off.held = true
      off.yaw.x = wrap(off.yaw.x + dyaw)
      off.pitch.x = clamp(off.pitch.x + dpitch, -1.3, 1.3)
      off.yaw.w = off.pitch.w = 0
    },
    release() {
      off.held = false
    },
    get offset() {
      return [off.yaw.x, off.pitch.x]
    },
    get held() {
      return off.held
    },
    /** True when the person's offset is back to zero and not held (the flight may end). */
    get settled() {
      return !off.held && Math.abs(off.yaw.x) < 1e-3 && Math.abs(off.pitch.x) < 1e-3
    },
    /** The view direction at t for the eye at `eye` (dt the frame's seconds). */
    step(t, dt, eye) {
      // yaw and pitch in the basis under the view centre (it turns slowly and smoothly; the basis under a high eye
      // swings as the eye passes over the globe, and that swing would add to the gaze's turn)
      const B = F.basis(plan.centreAt(Math.min(t, T())))
      const tEnd = Math.min(L.END_S, T() / 3)
      const w = want(t, eye, B)
      let [wy, wp] = yawPitch(w, B)
      const lim = opts.pitchLimits?.(eye)
      const aim = lim && (wp < lim[0] || wp > lim[1]) ? fromYawPitch(wy, clamp(wp, lim[0], lim[1]), B) : w
      if (!started) {
        // the gaze starts where the camera looks
        view.d = unit(sub(plan.from.target, plan.from.eye))
        started = true
        lastWant = aim
      }
      // the goal's own turn (feed-forward), at most 10 rad/s
      let ff = [0, 0, 0]
      if (dt > 0 && lastWant) {
        const ax = cross(lastWant, aim)
        const sn = len(ax)
        if (sn > 1e-12) ff = mul(ax, Math.min(10, Math.atan2(sn, dot(lastWant, aim)) / dt) / sn)
      }
      lastWant = aim
      if (dt > 0) {
        followDir(view, aim, ff, dt, L.W_MAX, L.AL_MAX)
        // the person's offset: held while dragging; else it goes back (free mode keeps it until the end)
        const back = !off.held && (mode !== 'free' || t > T() - tEnd - 1.2 || t >= T())
        if (back) {
          follow1(off.yaw, 0, 0, dt, L.W_MAX, L.AL_MAX)
          follow1(off.pitch, 0, 0, dt, L.W_MAX, L.AL_MAX)
          // the last thousandth of a radian (0.06 degrees) goes at once: the follower's tail would never end
          for (const o of [off.yaw, off.pitch]) if (Math.abs(o.x) < 1e-3 && Math.abs(o.w) < 0.01) (o.x = 0), (o.w = 0)
        }
      }
      // the last moments: the tracker is on the goal already (want() returns it); take out what is left. The
      // person's offset goes on top, and goes back on its own limits (after the end too: settled() says when)
      const goal = unit(sub(plan.to.target, eye))
      const k = smootherstep((t - (T() - L.SETTLE_S)) / L.SETTLE_S)
      if (k > 0 && stats.residual == null) (stats.residual = angleBetween(view.d, goal)), (stats.settle_w = len(view.w))
      let d = t >= T() ? goal : k > 0 ? slerp(view.d, goal, k) : view.d
      if (off.yaw.x || off.pitch.x) {
        const [vy, vp] = yawPitch(d, B)
        d = fromYawPitch(vy + off.yaw.x, clamp(vp + off.pitch.x, -1.55, 1.55), B)
      }
      if (lastW && dt > 0) {
        const wNow = angleBetween(lastW.d, d) / dt
        stats.w_max = Math.max(stats.w_max, wNow)
        if (lastW.w != null) stats.al_max = Math.max(stats.al_max, Math.abs(wNow - lastW.w) / dt)
        lastW = { d, w: wNow }
      } else lastW = { d, w: null }
      return d
    },
  }
}

/**
 * Fly a plan and its gaze at `hz` (default 60) and measure: the path's maxima (measurePath), the gaze's angular
 * speed and acceleration maxima (deg/s, deg/s^2, the person's drag excluded), the roll (0: the view's right stays
 * level), the end error, and the CPU per frame of the path and the gaze. drag(t) -> [dyaw, dpitch] or null:
 * a person dragging to look (its own motion is not counted against the gaze limits).
 */
export function flyAndMeasure(plan, gazeOpts = {}, { hz = 60, drag = null } = {}) {
  const gaze = createGaze(plan, gazeOpts)
  const dt = 1 / hz
  const T = plan.T
  let pathMs = 0,
    gazeMs = 0,
    frames = 0
  let prev = null,
    prevW = null,
    w_max = 0,
    al_max = 0,
    roll_max = 0,
    w_t = 0,
    al_t = 0,
    dragging = false
  const now = () => globalThis.performance?.now?.() ?? Date.now()
  let eye, d
  for (let t = 0; t <= T + 1e-9; t += dt) {
    const a = now()
    eye = plan.eyeAt(t)
    const b = now()
    const dr = drag?.(t)
    if (dr) gaze.look(dr[0], dr[1])
    else if (gaze.held) gaze.release()
    dragging = !!dr
    d = gaze.step(t, t === 0 ? 0 : dt, eye)
    const c = now()
    pathMs += b - a
    gazeMs += c - b
    frames++
    // roll: the camera's right (d x up) must have no up component; lookAt with the local up gives none
    const B = plan.frame.basis(eye)
    if (Math.abs(dot(d, B.up)) < 0.99) {
      const right = unit(cross(d, B.up))
      roll_max = Math.max(roll_max, Math.abs(Math.asin(clamp(dot(right, B.up), -1, 1))))
    }
    if (prev && !dragging && !prev.dragging) {
      const w = angleBetween(prev.d, d) / dt
      if (prevW != null && Math.abs(w - prevW) / dt > al_max) (al_max = Math.abs(w - prevW) / dt), (al_t = t)
      if (w > w_max) (w_max = w), (w_t = t)
      prevW = w
    } else prevW = null
    prev = { d, dragging }
  }
  // the last frame lands on T itself (flight-run applies the end pose once t passes T)
  if (frames && (frames - 1) * dt < T - 1e-9) d = gaze.step(T, T - (frames - 1) * dt, plan.eyeAt(T))
  const endEye = plan.eyeAt(T)
  const endDir = unit(sub(plan.to.target, plan.to.eye))
  const R2D = 180 / Math.PI
  return {
    T: plan.T,
    path: plan.measure(hz),
    gaze: { w_max_deg_s: w_max * R2D, w_at_s: w_t, al_max_deg_s2: al_max * R2D, al_at_s: al_t, roll_max_deg: roll_max * R2D, glances: gaze.stats.glances },
    end_eye_error_m: len(sub(endEye, plan.to.eye)),
    end_gaze_error_deg: angleBetween(d, endDir) * R2D,
    cpu: { frames, path_ms_per_frame: pathMs / frames, gaze_ms_per_frame: gazeMs / frames, plan_ms: plan.planMs },
  }
}

// ---------- Drift's camera assist, for walking and free flight (src/expedition/assist.js, ported)
/**
 * While the camera moves under its own power (a followed character walks, a drone cruises), a quiet
 * cinematographer turns the VIEW a little toward something worth framing ahead: on a third of the frame, its upper
 * part in shot. It never moves the eye. At most 0.15 rad of yaw and 0.12 of pitch, eased over about 1.5 s, a third
 * of that while the person steers. step() returns { yaw, pitch, level, focus, subject }.
 */
export function createAssist({ aspect = 0.46 } = {}) {
  const A = { subj: null, score: 0, t: 0, ay: 0, ap: 0, level: 0, focus: 0 }
  const third = () => Math.atan((0.72 * aspect) / 3)
  return {
    state: A,
    /**
     * eye (metres), forward (unit, horizontal), B (basis at the eye), subjects [{ point, name, h (height m), r }],
     * steering (the person touched within 1.5 s), on (moving and allowed), dt (s), clear(a, b) optional.
     */
    step({ eye, forward, B, subjects = [], steering = false, on = true, dt = 1 / 60, clear = null, pitch = 0 }) {
      A.t -= dt
      if (on && A.t <= 0) {
        A.t = 0.5
        let best = null,
          bs = 0
        for (const o of subjects) {
          const to = sub(o.point, eye)
          const horiz = sub(to, mul(B.up, dot(to, B.up)))
          const d = len(horiz)
          if (d < 70 || d > 1600) continue
          const ahead = dot(horiz, forward) / d
          if (ahead < 0.8) continue
          const size = Math.max(o.h ?? 40, (o.r ?? 20) * 2) / d
          let s = size * (ahead - 0.8) * 5
          if (o === A.subj || (A.subj && o.name === A.subj.name)) s *= 1.6
          if (s > bs) {
            const aim = add(o.point, mul(B.up, (o.h ?? 40) * 0.55))
            if (clear && !clear(eye, aim)) continue
            bs = s
            best = o
          }
        }
        A.subj = bs > 0.02 ? best : null
        A.score = bs
      }
      let ty = 0,
        tp = 0,
        lv = 0,
        fd = 0
      const S = on ? A.subj : null
      if (S) {
        const w = steering ? 0.35 : 1
        const to = sub(S.point, eye)
        const horiz = sub(to, mul(B.up, dot(to, B.up)))
        const d = len(horiz)
        const right = unit(cross(forward, B.up))
        let rel = Math.atan2(dot(horiz, right), dot(horiz, forward))
        const th = third()
        ty = clamp((rel - Math.sign(rel || 1) * th) * 0.35, -0.15, 0.15) * w
        const aimH = dot(to, B.up) + (S.h ?? 40) * 0.55
        tp = clamp((Math.atan2(aimH, d) - pitch) * 0.3, -0.12, 0.12) * w
        lv = 0.6 * w
        if (Math.abs(rel - ty) < 0.3) fd = Math.hypot(d, aimH)
      }
      const k = Math.min(1, dt * (on ? 0.7 : 3))
      A.ay += (ty - A.ay) * k
      A.ap += (tp - A.ap) * k
      A.level += (lv - A.level) * Math.min(1, dt)
      A.focus = fd
      return { yaw: A.ay, pitch: A.ap, level: A.level, focus: A.focus, subject: A.subj?.name ?? null }
    },
  }
}
