// Whole-body control for a muscle-driven tetrapod (anatomy.js): no keyed limb motion. A caller gives goals in the
// actor frame (where each hand or foot should hold or reach, where to look); this file turns them into the
// muscles' set points and feed-forward torques, and anatomy.js turns those into activations, Hill forces, joint
// torques and motion. The layers, each a textbook method:
//   1. balance: the whole-body centre of mass over the support polygon of the limbs that hold (static margin),
//      the capture point (Hof 2005) for the moving body, and an anticipatory weight shift before a limb lets go;
//   2. posture: a desired trunk pose (place, height, pitch, roll) from the holds and the balance target;
//   3. task space to joints: inverse kinematics of each limb (abduction, then a three-segment planar chain) from its
//      target in the frame of the desired trunk pose: equilibrium-point control (the lambda model, Feldman 1986),
//      so the limbs that hold push the trunk toward that pose through their contacts;
//   4. feed-forward: the body's weight shared over the holds (least squares, no pulls) and a virtual spring and
//      damper on the trunk's place (virtual model control, Pratt 2001), J^T of each hold's force plus the limb's
//      own gravity, as joint torques; anatomy.js shares each torque over the muscles that can give it;
//   5. reaching: a joint servo (stiffness and damping from the wanted movement time) toward the IK angles of the
//      target, which anatomy.js turns into a burst of activation on the muscles that can give the torque.
// No DOM, no three.js. Docs: docs/rooftop-stand-20261215.md; skill: skills/whole-body/SKILL.md.
import { forceLength } from './anatomy.js'

const { sin, cos, atan2, hypot, acos, max, min, abs, sqrt, PI } = Math
const G = 9.81
// Distance below a hold used by the balance controller's IK target (m).
export const HOLD_PRESS = 0.1
const clamp = (x, a, b) => max(a, min(b, x))

/**
 * A body description with an abduction joint on every limb (a hand can go out to the side, a foot push sideways)
 * and its two muscles (abductor, adductor; not drawn: no change to the skin), and a climber's shoulder (a fore
 * limb can be raised over the head: great apes flex the shoulder to about 180 degrees). The body is copied.
 *   fore, hind: { rest, lo, hi } of the abduction (radians); strength: each muscle's peak force in body weights.
 */
export function withAbduction(body, { fore = { rest: 0.06, lo: -1.3, hi: 1.9 }, hind = { rest: 0.06, lo: -0.35, hi: 0.8 }, strength = 6, overhead = 2.9, reach = 2.2 } = {}) {
  const W = body.trunk.mass * G
  const limbs = body.limbs.map((l) => ({
    ...l,
    abduct: { ...(l.fore ? fore : hind) },
    segments: l.segments.map((s, k) => (l.fore && k === 0 ? { ...s, hi: max(s.hi, overhead) } : { ...s })),
  }))
  // the shoulder's two muscles get a climber's long fibres (x reach): with the street body's fibres a raised arm
  // shortens the deltoid past where it can pull and stretches the latissimus into its passive spring
  const muscles = body.muscles.map((m) =>
    /^fore[LR]0$/.test(m.joint) ? { ...m, fibre: m.fibre * reach, optimal: m.optimal * reach, slack: m.slack * reach } : m,
  )
  const extra = []
  for (const l of limbs) {
    const L = l.segments.reduce((s, g) => s + g.length, 0)
    const s = l.name.slice(-1)
    const kind = l.fore ? 'f' : 'h'
    for (const sign of [1, -1])
      extra.push({
        name: (sign > 0 ? 'abd' : 'add') + kind + s,
        joint: l.name + 'a',
        sign,
        r: 0.1 * L,
        fmax: strength * W,
        fibre: 0.5 * L,
        optimal: 0.5 * L,
        slack: 0.125 * L,
        vmax: body.muscles[0]?.vmax ?? 3,
        origin: null,
        insertion: null,
        radius: 0.05 * L,
        outward: null,
        shape: false,
      })
  }
  return { ...body, limbs, muscles: [...muscles, ...extra] }
}

// ---- small geometry ------------------------------------------------------------------------------------------

const rotX = (a, p) => {
  const c = cos(a), s = sin(a)
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]
}
const rotZ = (a, p) => {
  const c = cos(a), s = sin(a)
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]
}
/** Actor frame -> trunk frame for a trunk pose { x, y, z, pitch, roll } (inverse of anatomy.js trunkToActor). */
export function toTrunk(pose, p) {
  const q = [p[0] - (pose.x ?? 0), p[1] - pose.y, p[2] - (pose.z ?? 0)]
  return rotX(-pose.pitch, rotZ(-pose.roll, q))
}
/** Trunk frame -> actor frame. */
export function toActor(pose, p) {
  const q = rotZ(pose.roll, rotX(pose.pitch, p))
  return [q[0] + (pose.x ?? 0), q[1] + pose.y, q[2] + (pose.z ?? 0)]
}

/** A limb's end (trunk frame) for joint angles { name: rad } (anatomy.js layout: the plane chain, then abduction). */
export function limbFK(limb, angles, out = [0, 0, 0]) {
  const r = limb.attach
  let phi = 0,
    x = 0,
    y = 0,
    z = 0
  limb.segments.forEach((s, k) => {
    phi += angles[limb.name + k]
    x += (s.splay ?? 0) * s.length
    y -= cos(phi) * s.length
    z += sin(phi) * s.length
  })
  const a = limb.abduct || limb.ab ? angles[limb.name + 'a'] ?? 0 : 0
  const t = limb.side * a
  out[0] = r[0] + x * cos(t) - y * sin(t)
  out[1] = r[1] + x * sin(t) + y * cos(t)
  out[2] = r[2] + z
  return out
}

/**
 * Inverse kinematics of one limb (anatomy.js layout): abduction about the trunk's forward axis at the root, then a
 * three-segment chain in its plane, segment k along (0, -cos phi, sin phi). An analytic seed (the plane through the
 * target, both ways round; two-segment law of cosines to the wrist), refined by damped least squares (Wampler 1986)
 * within the joint limits, with the end's attitude (phi of the last segment) as a weak second task. target: trunk
 * frame. end: the last segment's absolute angle (the hand's or foot's attitude), or null for its rest.
 * opts: wide (try raised-arm seeds), bend (the least flexion of the middle joint, rad: an elbow that is never locked
 * straight; the joint's own limits still hold), wrist (a target angle of the last joint, in place of `end`: a cocked
 * or snapped wrist relative to the forearm). fine tightens the refinement stop for a precise grip.
 * previous is an optional map of joint targets. Reuse it only if both new tasks converge closely.
 * Returns the angles, position error (m), reach, clamped (error over 0.25 m), and counts of work.
 */
export function limbIK(limb, target, end = null, { wide = true, bend = null, wrist = null, fine = false, previous = null } = {}) {
  const r = limb.attach
  const dx = target[0] - r[0],
    dy = target[1] - r[1],
    dz = target[2] - r[2]
  const spec = limb.abduct ?? limb.ab ?? null
  const segs = limb.segments
  const [L1, L2, L3] = segs.map((s) => s.length)
  const rest = segs.reduce((s, g) => s + g.rest, 0)
  const phi3 = end ?? rest
  const names = [...segs.map((_, k) => limb.name + k), ...(spec ? [limb.name + 'a'] : [])]
  // a bent elbow: the middle joint's limit on the side of straight moves in by `bend` (toward its flexion)
  const flex = segs[1].hi + segs[1].lo > 0 ? 1 : -1
  const segLo = segs.map((s, k) => (k === 1 && bend != null && flex > 0 ? min(s.hi - 0.05, max(s.lo, bend)) : s.lo)),
    segHi = segs.map((s, k) => (k === 1 && bend != null && flex < 0 ? max(s.lo + 0.05, min(s.hi, -bend)) : s.hi))
  const lo = [...segLo, ...(spec ? [spec.lo] : [])],
    hi = [...segHi, ...(spec ? [spec.hi] : [])]
  function seed(th) {
    const out = {}
    const a = spec ? clamp(limb.side * th, spec.lo, spec.hi) : 0
    if (spec) out[limb.name + 'a'] = a
    const t = limb.side * a
    const Y = -dx * sin(t) + dy * cos(t)
    const wy = Y + cos(phi3) * L3,
      wz = dz - sin(phi3) * L3
    const d = clamp(hypot(wy, wz), abs(L1 - L2) + 0.02, 0.995 * (L1 + L2))
    const phiW = atan2(wz, -wy)
    const alpha = acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
    const beta = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1))
    const bend = segs[1].hi + segs[1].lo > 0 ? 1 : -1
    const p1 = phiW - bend * alpha,
      t2 = bend * beta
    ;[p1, t2, wrist ?? phi3 - p1 - t2].forEach((v, k) => (out[limb.name + k] = clamp(v, segLo[k], segHi[k])))
    return out
  }
  const e = [0, 0, 0]
  const err = (q) => {
    limbFK(limb, q, e)
    return hypot(target[0] - e[0], target[1] - e[1], target[2] - e[2])
  }
  const L = L1 + L2 + L3
  const w = end == null && wrist == null ? 0.15 : 0.6
  const p = [0, 0, 0], d = [0, 0, 0]
  const tolerance = fine ? 0.00025 : 0.02
  let iterations = 0
  const attitude = q => w * (wrist != null ? wrist - q[names[2]] : phi3 - (q[names[0]] + q[names[1]] + q[names[2]]))
  // Copy only this chain. A new bend constraint can exclude the old pose.
  // If the target moved out of this branch, try the ordinary seeds below.
  if (previous && names.every(n => Number.isFinite(previous[n]))) {
    const q = {}
    names.forEach((n, i) => { q[n] = clamp(previous[n], lo[i], hi[i]) })
    refine(q)
    const error = err(q)
    if (error < 0.002 && abs(attitude(q)) < 0.002)
      return { angles: q, error, reach: hypot(dx, dy, dz) / L, clamped: false, iterations, reused: true }
  }
  const th0 = atan2(dx, -dy)
  const seeds = [seed(th0)]
  if (spec) {
    seeds.push(seed(th0 > 0 ? th0 - PI : th0 + PI))
    // a target above the root: a raised arm, out to the side by steps
    if (dy > -0.3 * (L1 + L2) && wide) for (const a of [-0.9, -0.4, 0.2, 0.7, 1.2]) seeds.push(seed(limb.side * a))
  }
  // damped least squares on position (3 rows) and the end's attitude (1 row, weight w)
  let best = null,
    bestErr = Infinity
  for (const q of seeds) {
    refine(q)
    const e2 = err(q)
    if (e2 < bestErr) (best = q), (bestErr = e2)
  }
  return { angles: best, error: bestErr, reach: hypot(dx, dy, dz) / L, clamped: bestErr > 0.25, iterations, reused: false }
  function refine(q) {
  for (let it = 0; it < 12; it++) {
    limbFK(limb, q, p)
    const res = [target[0] - p[0], target[1] - p[1], target[2] - p[2], attitude(q)]
    if (hypot(res[0], res[1], res[2]) < tolerance && abs(res[3]) < tolerance) break
    iterations++
    // Jacobian by finite differences
    const J = names.map((n) => {
      const v = q[n]
      q[n] = v + 1e-4
      limbFK(limb, q, d)
      q[n] = v
      const k = n.endsWith('a') ? 0 : wrist != null ? (n === names[2] ? w : 0) : w
      return [(d[0] - p[0]) / 1e-4, (d[1] - p[1]) / 1e-4, (d[2] - p[2]) / 1e-4, k]
    })
    // (J J^T + l^2 I) y = res ; dq = J^T y
    const A = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => J.reduce((s, col) => s + col[i] * col[j], 0) + (i === j ? 0.04 : 0)))
    const y = solve(A, res)
    names.forEach((n, i) => {
      const step = J[i].reduce((s, v, r2) => s + v * y[r2], 0)
      q[n] = clamp(q[n] + clamp(step, -0.5, 0.5), lo[i], hi[i])
    })
  }
  }
}

/** Convex hull (x, z) of points [[x, z], ...], counter-clockwise. */
export function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const crossZ = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo = [], hi = []
  for (const q of p) {
    while (lo.length >= 2 && crossZ(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop()
    lo.push(q)
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]
    while (hi.length >= 2 && crossZ(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop()
    hi.push(q)
  }
  return lo.slice(0, -1).concat(hi.slice(0, -1))
}
/**
 * Signed margin (m) of a point inside a support polygon: the distance to the nearest edge, negative outside. Two
 * holds give a line (margin: minus the distance to the segment), one a point.
 */
export function supportMargin(poly, q) {
  if (!poly.length) return -Infinity
  if (poly.length === 1) return -hypot(q[0] - poly[0][0], q[1] - poly[0][1])
  const seg = (a, b) => {
    const ex = b[0] - a[0], ez = b[1] - a[1]
    const t = clamp(((q[0] - a[0]) * ex + (q[1] - a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1)
    return hypot(q[0] - a[0] - t * ex, q[1] - a[1] - t * ez)
  }
  if (poly.length === 2) return -seg(poly[0], poly[1])
  let inside = true,
    best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    const c = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])
    if (c < 0) inside = false
    best = min(best, seg(a, b))
  }
  return inside ? best : -best
}
/** The point of a convex polygon farthest from its edges (approximately: the vertex mean pulled to the inside). */
export function polygonCentre(poly) {
  let x = 0, z = 0
  for (const p of poly) (x += p[0]), (z += p[1])
  return [x / poly.length, z / poly.length]
}

/**
 * Vertical shares of a weight W over holds at (x, z), so that the sum is W and the moments about the centre of mass
 * c vanish: the least-norm solution, negative shares removed (a hold cannot pull) and the rest solved again.
 */
export function weightShares(holds, c, W) {
  let idx = holds.map((_, i) => i)
  for (let pass = 0; pass < 4; pass++) {
    const n = idx.length
    if (!n) return holds.map(() => 0)
    // A f = b, A rows: 1, (x - cx), (z - cz); f = A^T (A A^T)^-1 b
    const A = [idx.map(() => 1), idx.map((i) => holds[i][0] - c[0]), idx.map((i) => holds[i][1] - c[1])]
    const rows = n >= 3 ? 3 : n === 2 ? 2 : 1
    const M = []
    for (let a = 0; a < rows; a++) {
      M.push([])
      for (let b = 0; b < rows; b++) M[a].push(A[a].reduce((s, v, k) => s + v * A[b][k], 0) + (a === b ? 1e-6 : 0))
    }
    const rhs = [W, 0, 0].slice(0, rows)
    const y = solve(M, rhs)
    const f = idx.map((_, k) => y.reduce((s, v, a) => s + v * A[a][k], 0))
    if (f.every((v) => v >= 0)) {
      const out = holds.map(() => 0)
      idx.forEach((i, k) => (out[i] = f[k]))
      return out
    }
    idx = idx.filter((_, k) => f[k] > 0)
  }
  const out = holds.map(() => 0)
  idx.forEach((i) => (out[i] = W / idx.length))
  return out
}
function solve(M, b) {
  const n = b.length
  const a = M.map((r, i) => [...r, b[i]])
  for (let i = 0; i < n; i++) {
    let p = i
    for (let r = i + 1; r < n; r++) if (abs(a[r][i]) > abs(a[p][i])) p = r
    ;[a[i], a[p]] = [a[p], a[i]]
    const d = a[i][i] || 1e-12
    for (let r = 0; r < n; r++) {
      if (r === i) continue
      const k = a[r][i] / d
      for (let c = i; c <= n; c++) a[r][c] -= k * a[i][c]
    }
  }
  return a.map((r, i) => r[n] / (r[i] || 1e-12))
}

/** Minimum-jerk blend 0..1 (Flash and Hogan 1985): the smooth, bell-shaped speed of a reaching hand. */
export const minJerk = (s) => {
  const t = clamp(s, 0, 1)
  return t * t * t * (10 - 15 * t + 6 * t * t)
}

// ---- the controller ------------------------------------------------------------------------------------------

/**
 * A whole-body controller on a simulation (anatomy.js createAnatomy of a body with abduction: withAbduction).
 * totalMass (kg) includes the head and limbs. Use it when body.trunk.mass already
 * describes the full mass supported by anatomy. By default the masses are additive.
 * Each frame: set goals, then step(dt). Goals (actor frame, metres):
 *   holds:  { limbName: [x, y, z] } where a limb holds (y: the top of the hold); a limb with no hold and no reach
 *           folds to its rest pose
 *   reach:  { limbName: { point: [x, y, z], end?: phi, time?, wait?, bend?, wrist?, whip? } } a limb that reaches (a
 *           swat, a grab): it lets go of its hold, and the balance layer shifts the weight first. bend: the least
 *           elbow (knee) flexion, rad; wrist: the last joint's target, rad; whip 0..1: proximal-to-distal servo pace
 *   crouch: 0..1 (lower the trunk), rear: radians (pitch the front up), lean: [x, z] metres (shift the trunk)
 *   look:   head yaw target (radians), neck: neck pitch target (radians, absolute) or null
 *   surface: (x, z) -> the height a free hand or foot meets there (actor frame; a roof under a swat), or null
 * reach.damping scales the velocity gain of the reach servo (default 1).
 * reach.fine requests a more precise solve. reach.track also tries the last command first.
 * reach.onAim(ik) can observe the resulting target angles before the muscles respond.
 * reach.support selects 'planned' (default), 'measured' or 'both' for the
 * release decision. The measured test requires every remaining pad to
 * carry over 1% of body weight and uses their current centres. A free
 * limb and a timeout still bypass these tests. reach.commit holds a go
 * decision for the lifetime of that reach command.
 * goals.press can hold one createPadPress controller. It runs only on
 * a named hold with no reach pending for that limb.
 * step(dt, { force, effort, aimWeight }) accepts a trunk-centre force (N),
 * extra muscle torque requests by joint name (N m), and an optional weight
 * on limb angle errors during takeover (0..1). Returns controller state.
 */
export function createWholeBody(sim, { stand = null, shift = 1.6, settle = 0.25, margin: minMargin = 0.35, shiftPeriod = 1.6, totalMass = null } = {}) {
  const body = sim.body
  const limbMass = body.limbs.reduce((s, l) => s + l.segments.reduce((a, g) => a + g.mass, 0), 0)
  const M = totalMass ?? (body.trunk.mass + limbMass + body.head.mass)
  const trunkMass = totalMass == null ? body.trunk.mass : M - limbMass - body.head.mass
  if (totalMass != null && !(Number.isFinite(M) && trunkMass > 0)) throw new RangeError('totalMass must leave positive mass for the trunk')
  const W = M * G
  // the trunk's natural height over its holds: the rest pose's (anatomy settle); crouch lowers it
  const height = stand ?? body.trunk.height
  const omega = sqrt(G / height)
  const goals = { holds: {}, reach: {}, crouch: 0, rear: 0, lean: [0, 0], look: 0, neck: null, surface: null }
  const desired = { x: 0, y: height, z: 0, pitch: 0, roll: 0 }
  const drive = { angle: {}, torque: {}, pd: {} }
  // a reach waits on its hold while the weight shifts off it (anticipatory postural adjustment), at most `wait` s
  const waiting = {}
  const committed = {}
  const state = { com: [0, 0, 0], comV: [0, 0, 0], margin: 0, capture: 0, support: [], shares: {}, shifted: true, ready: {} }
  let lastCom = null
  const limbs = sim.limbs

  function centreOfMass() {
    const t = sim.trunk
    let mx = trunkMass * t.x,
      my = trunkMass * t.y,
      mz = trunkMass * t.z
    for (const l of limbs)
      l.segments.forEach((g, k) => {
        const a = sim.trunkPoint(l.points[k]), b = sim.trunkPoint(l.points[k + 1])
        mx += g.mass * 0.5 * (a[0] + b[0])
        my += g.mass * 0.5 * (a[1] + b[1])
        mz += g.mass * 0.5 * (a[2] + b[2])
      })
    const h = sim.headFrame.origin
    mx += body.head.mass * h[0]
    my += body.head.mass * h[1]
    mz += body.head.mass * h[2]
    return [mx / M, my / M, mz / M]
  }

  /** Is the limb holding now (its end on its hold)? */
  const holding = (l) => !!l.contact

  function step(dt, { force = null, effort = null, aimWeight = 1 } = {}) {
    if (!(dt > 0)) return state
    if (!(aimWeight >= 0 && aimWeight <= 1 && Number.isFinite(aimWeight))) throw RangeError('Invalid aim weight')
    // 1. balance: support polygon of the limbs that hold and will keep holding
    const com = centreOfMass()
    if (lastCom) for (let i = 0; i < 3; i++) state.comV[i] = (com[i] - lastCom[i]) / dt
    lastCom = com
    state.com = com
    const keep = limbs.filter((l) => goals.holds[l.name] && !goals.reach[l.name])
    const keepPoly = hull(keep.map((l) => [goals.holds[l.name][0], goals.holds[l.name][2]]))
    const keepMargin = supportMargin(keepPoly, [com[0], com[2]])
    let measured
    // which reaches may go now: the limb is free, or the others hold the weight with a margin, or it waited enough
    const going = {}
    for (const l of limbs) {
      const r = goals.reach[l.name]
      if (!r) {
        delete waiting[l.name]
        if (committed[l.name]) delete committed[l.name]
        continue
      }
      const policy = r.support ?? 'planned'
      if (policy !== 'planned' && policy !== 'measured' && policy !== 'both') throw RangeError('Unknown reach support')
      if (committed[l.name] && (!r.commit || committed[l.name] !== r)) {
        delete committed[l.name]
        delete waiting[l.name]
      }
      waiting[l.name] = (waiting[l.name] ?? 0) + dt
      let go = committed[l.name] === r || !l.contact || !goals.holds[l.name] || waiting[l.name] >= (r.wait ?? 0.6)
      if (!go && (policy === 'measured' || keepMargin >= minMargin)) {
        if (policy === 'planned') go = true
        else {
          // One measured polygon suffices for simultaneous reach requests.
          measured ??= keep.every(p => p.contact && p.force[1] > 0.01 * W) &&
            supportMargin(hull(keep.map(p => [p.end[0], p.end[2]])), [com[0], com[2]]) >= minMargin
          go = measured
        }
      }
      if (r.commit && go) committed[l.name] = r
      going[l.name] = go
    }
    state.going = going
    const supportNow = limbs.filter((l) => goals.holds[l.name] && holding(l))
    const poly = keepPoly
    state.support = poly
    state.margin = keepMargin
    // the capture point: where the centre of mass would come to rest over a point support (x + v / omega)
    const cp = [com[0] + state.comV[0] / omega, com[2] + state.comV[2] / omega]
    state.capture = supportMargin(poly, cp)
    // 2. posture: the trunk's place puts the centre of mass over the middle of the support that will hold (an
    // anticipatory shift before a limb lets go), its height over the holds, its pitch and roll from them
    const mid = poly.length ? polygonCentre(poly) : [com[0], com[2]]
    const offX = com[0] - sim.trunk.x,
      offZ = com[2] - sim.trunk.z
    const gx = mid[0] - offX + goals.lean[0],
      gz = mid[1] - offZ + goals.lean[1]
    // eased toward the goal at a body's pace (shift metres a second at most)
    const k = 1 - Math.exp(-dt / settle)
    const ddx = clamp((gx - desired.x) * k, -shift * dt, shift * dt),
      ddz = clamp((gz - desired.z) * k, -shift * dt, shift * dt)
    desired.x += ddx
    desired.z += ddz
    const all = limbs.filter((l) => goals.holds[l.name])
    let hy = 0, front = 0, back = 0, nf = 0, nb = 0, left = 0, right = 0, nl = 0, nr = 0
    for (const l of all) {
      const y = goals.holds[l.name][1]
      hy += y
      if (l.fore) (front += y), nf++
      else (back += y), nb++
      if (l.side > 0) (left += y), nl++
      else (right += y), nr++
    }
    hy = all.length ? hy / all.length : 0
    const span = 0.5 * (limbs.find((l) => l.fore).attach[2] - limbs.find((l) => !l.fore).attach[2]) * 2
    const width = 2 * abs(limbs.find((l) => l.fore).attach[0])
    const pitchHolds = nf && nb ? -atan2(front / nf - back / nb, span) : 0
    const rollHolds = nl && nr ? atan2(left / nl - right / nr, width) : 0
    desired.y += (hy + height * (1 - 0.25 * goals.crouch) - desired.y) * k
    desired.pitch += (clamp(pitchHolds - goals.rear, -0.9, 0.6) - desired.pitch) * k
    desired.roll += (clamp(rollHolds, -0.5, 0.5) - desired.roll) * k
    // 3. each limb's target, from the desired trunk pose
    const ff = drive.torque
    for (const key in ff) delete ff[key]
    // a virtual spring and damper on the trunk's place (virtual model control, Pratt 2001): the horizontal force the
    // holds must give to bring the body to its desired place, shared over them
    const wn = (2 * PI) / shiftPeriod
    const Fh = [M * (wn * wn * (desired.x - sim.trunk.x) - 1.6 * wn * sim.trunk.vx), M * (wn * wn * (desired.z - sim.trunk.z) - 1.6 * wn * sim.trunk.vz)]
    const fhMax = 0.5 * W
    const fh = hypot(Fh[0], Fh[1])
    if (fh > fhMax) (Fh[0] *= fhMax / fh), (Fh[1] *= fhMax / fh)
    const shares = weightShares(
      supportNow.map((l) => [goals.holds[l.name][0], goals.holds[l.name][2]]),
      [com[0], com[2]],
      W,
    )
    state.shares = {}
    supportNow.forEach((l, i) => (state.shares[l.name] = shares[i] / W))
    for (const l of limbs) {
      const reach = going[l.name] ? goals.reach[l.name] : null
      const hold = goals.holds[l.name]
      let target, end = null
      // a limb that moves through the air aims from where the trunk is (a hold's limb, from where it should be: it
      // pushes the trunk there)
      const actual = { x: sim.trunk.x, y: sim.trunk.y, z: sim.trunk.z, pitch: sim.trunk.pitch, roll: sim.trunk.roll }
      if (reach) {
        target = toTrunk(actual, reach.point)
        end = reach.end ?? null
      } else if (hold) {
        // the pad's centre on the hold, pressed a little into it (the contact's sink carries the weight)
        target = toTrunk(l.contact ? desired : actual, [hold[0], hold[1] + l.radius - HOLD_PRESS, hold[2]])
      } else target = null
      // the height a hand or foot meets: its hold's top, or (reaching, free) the surface under it, or nothing
      const endNow = sim.trunkPoint(l.points[l.segments.length])
      l.support = hold && !reach ? hold[1] : goals.surface ? goals.surface(endNow[0], endNow[2]) : -1e3
      for (const j of [...l.joints, ...(l.ab ? [l.ab] : [])]) delete drive.pd[j.name]
      if (target) {
        const ik = limbIK(l, target, end, { wide: !!reach, bend: reach?.bend ?? null, wrist: reach?.wrist ?? null,
          fine: reach?.fine || reach?.track, previous: reach?.track ? drive.angle : null })
        Object.assign(drive.angle, ik.angles)
        reach?.onAim?.(ik)
        state.ready[l.name] = !ik.clamped
        // a fast reach (a swat: reach.time seconds) servos its joints to the target at that pace; so does a limb
        // that should hold and has not got there (placing a hand: 0.6 s)
        const pace = reach?.time ?? (hold && !l.contact ? 0.6 : 0)
        if (pace) {
          // a reach (not a placing) leads with the shoulder and lets the distal joints follow later and faster at
          // the end (proximal-to-distal sequencing, the whip of a throw or a strike): the root's servo is stiffer
          // than the elbow's, the elbow's than the wrist's (reach.whip 0..1, 0 = one pace for all)
          const whip = reach ? (reach.whip ?? 0) : 0
          for (const j of [...l.joints, ...(l.ab ? [l.ab] : [])]) {
            const k = j.k < 0 ? 0 : j.k
            const w = (2 * PI) / (2 * pace * (1 + whip * (0.35 * k - 0.3)))
            drive.pd[j.name] = [w * w, 1.6 * w * (reach?.damping ?? 1)]
          }
        }
      } else {
        for (const [k2, s] of l.segments.entries()) drive.angle[l.name + k2] = s.rest
        if (l.ab) drive.angle[l.name + 'a'] = l.ab.rest
      }
      // 4. feed-forward: the share of the weight this hold carries, through the limb's Jacobian, plus the
      // limb's own weight (both as joint torques in the anatomy's sign convention)
      const share = supportNow.includes(l) ? shares[supportNow.indexOf(l)] : 0
      const on = supportNow.includes(l) ? 1 / supportNow.length : 0
      feedForward(l, [Fh[0] * on, share * 0.85, Fh[1] * on], ff)
    }
    const press = goals.press
    if (press) {
      if (goals.holds[press.limb] && !goals.reach[press.limb]) press.addTo(ff)
      else press.requestN = 0
    }
    // Extra requested muscle torques (N m), subject to the same activation
    // delay and force limits as the weight carried by the supporting limbs.
    if (effort) for (const joint in effort) ff[joint] = (ff[joint] ?? 0) + effort[joint]
    drive.angle.yaw = goals.look
    if (goals.neck != null) drive.angle.neck = goals.neck
    else delete drive.angle.neck
    // Start near the measured angle when another controller lets go.
    // Keep the weight-bearing torque and the velocity feedback throughout.
    if (aimWeight < 1) {
      for (const j of sim.joints) {
        if (!j.limb) continue
        const a = drive.angle[j.name]
        if (a != null) drive.angle[j.name] += (j.angle - a) * (1 - aimWeight)
      }
    }
    sim.step(dt, { drive, free: true, force })
    return state
  }

  // J^T of an upward force at the limb's end (actor up, in the trunk frame) and the limb's own gravity, as the
  // muscles' torque (the opposite of the load) for each joint about its axis
  function feedForward(l, Fa, out) {
    const n = l.segments.length
    const t = sim.trunk
    const up = rotX(-t.pitch, rotZ(-t.roll, [0, 1, 0]))
    const F = rotX(-t.pitch, rotZ(-t.roll, Fa))
    const pts = l.points
    const c = l.abc ?? 1, s = l.abs ?? 0
    const hingeAxis = [-c, -s, 0]
    const joints = [...l.joints.map((j, k) => ({ name: j.name, at: pts[k], from: k, axis: hingeAxis }))]
    if (l.ab) joints.push({ name: l.ab.name, at: l.attach, from: 0, axis: [0, 0, l.side] })
    for (const j of joints) {
      let q = 0
      const e = pts[n]
      const r = [e[0] - j.at[0], e[1] - j.at[1], e[2] - j.at[2]]
      // torque of the hold's push on the limb (F = Fup * up) about the axis: the muscles give its opposite
      const tq = cross3(r, F)
      q -= dot3(tq, j.axis)
      for (let k = j.from; k < n; k++) {
        const a = pts[k], b = pts[k + 1]
        const rc = [(a[0] + b[0]) / 2 - j.at[0], (a[1] + b[1]) / 2 - j.at[1], (a[2] + b[2]) / 2 - j.at[2]]
        const m = l.segments[k].mass
        const g = cross3(rc, [-up[0] * G * m, -up[1] * G * m, -up[2] * G * m])
        q -= dot3(g, j.axis)
      }
      out[j.name] = q
    }
  }

  return {
    sim,
    goals,
    desired,
    state,
    mass: M,
    weight: W,
    step,
    centreOfMass,
    /** Put each hand and foot's grip on its hold (a start on the holds, not a step there: the anchors only). */
    plant() {
      for (const l of limbs) {
        const h = goals.holds[l.name]
        if (h && l.contact) (l.contact[0] = h[0]), (l.contact[1] = h[2])
      }
    },
    /** Settle on the current holds (a few seconds of steps). */
    settle(seconds = 3, dt = 1 / 60) {
      for (let i = 0; i < seconds / dt; i++) step(dt)
      return state
    },
    /** The force of a hand or foot on its hold (N, actor frame) and whether it holds. */
    load: (name) => {
      const l = sim.limb(name)
      return { holding: !!l.contact, force: l.force.slice() }
    },
    /** How far a limb could reach a point (actor frame) from the trunk as it is: 0..1 of the chain; >1 out of reach. */
    reachOf(name, p) {
      const l = sim.limb(name)
      const t = toTrunk({ x: sim.trunk.x, y: sim.trunk.y, z: sim.trunk.z, pitch: sim.trunk.pitch, roll: sim.trunk.roll }, p)
      const L = l.segments.reduce((s, g) => s + g.length, 0)
      return hypot(t[0] - l.attach[0], t[1] - l.attach[1], t[2] - l.attach[2]) / L
    },
    /** A limb's end (pad centre) in the actor frame. */
    endOf: (name) => sim.trunkPoint(sim.limb(name).points[sim.limb(name).segments.length]),
    forceLength,
  }
}
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
