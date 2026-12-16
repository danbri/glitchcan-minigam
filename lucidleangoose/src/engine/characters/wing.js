// A flapping wing driven by its muscles: the skeleton of a bat-like wing (humerus, radius and ulna, a manus of long
// digits) on a three-axis shoulder (elevation, sweep, pronation) and a fold joint (elbow and wrist coupled, as the
// radius and ulna couple them in birds), Hill muscles with moment arms on those joints (pectoralis for the
// downstroke, supracoracoideus over its pulley for the upstroke, deltoid and latissimus for sweep, pronator and
// supinator, biceps, triceps and the carpal muscles for the fold, membrane tensors), a membrane (patagium) of XPBD
// cloth anchored to the digits on the shared soft solver, quasi-steady aerodynamics on the membrane's panels, and a
// central pattern generator whose frequency and drive follow a flight model's demand. No keyed limb motion: the
// pattern generator excites muscles; joint angles come from their torques, the air, gravity and the soft limits.
// No DOM, no three.js. Docs: docs/squibb-anatomy-20261215.md; skill: skills/tetrapods/SKILL.md (Wings).
import { forceLength, forceVelocity, forcePassive, softLayer } from './anatomy.js'
import { compileSoft } from '../../../../lucid/core/physics/soft-model.js'
import { SoftXpbd } from './xpbd.js'

const { sin, cos, hypot, max, min, abs, exp, sqrt, PI, atan2 } = Math
const G = 9.81
const clamp = (x, a, b) => max(a, min(b, x))
const TAU = 2 * PI
// a phase in cycles warped so that warped 0.5 (the bottom of the stroke) comes at `down`: linear within each half
export function strokeWarp(ph, down) {
  const f = ph - Math.floor(ph)
  return Math.floor(ph) + (f < down ? (0.5 * f) / down : 0.5 + (0.5 * (f - down)) / (1 - down))
}

// ---- small vectors and the rotation of the shoulder (Euler YXZ, as the field compiler reads a transform) ----
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scl3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const len3 = (a) => hypot(a[0], a[1], a[2])
const unit3 = (a) => scl3(a, 1 / (len3(a) || 1))
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** The 3x3 matrix (row major) of Euler angles in radians, order YXZ: Ry * Rx * Rz (three.js). */
export function eulerYXZ(x, y, z) {
  const a = cos(x),
    b = sin(x),
    c = cos(y),
    d = sin(y),
    e = cos(z),
    f = sin(z)
  const ce = c * e,
    cf = c * f,
    de = d * e,
    df = d * f
  return [ce + df * b, de * b - cf, a * d, a * f, a * e, -b, cf * b - de, df + ce * b, a * c]
}
export const mulM = (m, p) => [
  m[0] * p[0] + m[1] * p[1] + m[2] * p[2],
  m[3] * p[0] + m[4] * p[1] + m[5] * p[2],
  m[6] * p[0] + m[7] * p[1] + m[8] * p[2],
]
const mulMT = (m, p) => [
  m[0] * p[0] + m[3] * p[1] + m[6] * p[2],
  m[1] * p[0] + m[4] * p[1] + m[7] * p[2],
  m[2] * p[0] + m[5] * p[1] + m[8] * p[2],
]

/** A smooth window on the phase circle: 1 inside [on, off) (wrapping), with ramps of `ramp` (fractions of a cycle). */
export function burst(phase, on, off, ramp = 0.06) {
  const span = (((off - on) % 1) + 1) % 1
  const u = (((phase - on) % 1) + 1) % 1
  if (u > span + ramp && u < 1 - ramp) return 0
  const rise = u < span ? min(1, u / ramp) : 0
  const s = (x) => x * x * (3 - 2 * x)
  if (u >= 1 - ramp) return 0 // before the start (wrapped): the window starts at on
  if (u < span) return s(rise)
  return s(clamp(1 - (u - span) / ramp, 0, 1))
}

/** The wing's degrees of freedom: elevation (+ up), sweep (+ forward), pronation (+ leading edge down), fold. */
export const WING_JOINTS = Object.freeze(['elev', 'sweep', 'pron', 'fold'])

/**
 * The membrane (patagium) of one wing as part of a soft-model description (physics.soft): the digit stations are
 * kinematic points (the bones place them), each bay between two digits has a free node at every station level, held
 * by links of the 'patagium' tissue to the two digits, along the bay and across to the next level. rays: the digit
 * stations [ray][station] in the wing's rest pose (body frame, metres); areal: kg/m^2. Returns { points,
 * constraints, nodes (free node ids [bay][station]), anchors ([ray][station] ids), triangles ([[id, id, id]]) }.
 */
export function membraneLayer(rays, { prefix = 'pat', areal = 0.8, pretension = 0.97 } = {}) {
  const points = [],
    constraints = [],
    triangles = []
  const anchors = rays.map((ray, r) => ray.map((p, j) => prefix + '.r' + r + '.' + j))
  rays.forEach((ray, r) =>
    ray.forEach((p, j) =>
      j === 0 && r > 0
        ? null
        : points.push({
            id: anchors[r][j],
            at: p.map((x) => +x.toFixed(4)),
            pose: true,
            from: 'digit ' + r + ' station ' + j,
          }),
    ),
  )
  // every ray starts at the wrist: one shared point
  for (let r = 1; r < rays.length; r++) anchors[r][0] = anchors[0][0]
  const nodes = []
  const at = (id) => {
    const m = /\.r(\d+)\.(\d+)$/.exec(id)
    if (m) return rays[+m[1]][+m[2]]
    const n = /\.b(\d+)\.(\d+)$/.exec(id)
    return lerp3(rays[+n[1]][+n[2]], rays[+n[1] + 1][+n[2]], 0.5)
  }
  const link = (a, b, tension = pretension) =>
    constraints.push({
      type: 'distance',
      a,
      b,
      tissue: 'patagium',
      rest: +(tension * len3(sub3(at(a), at(b)))).toFixed(4),
    })
  for (let b = 0; b + 1 < rays.length; b++) {
    const row = []
    const A = anchors[b],
      B = anchors[b + 1]
    for (let j = 1; j < rays[b].length; j++) {
      const id = prefix + '.b' + b + '.' + j
      // the node's mass: the membrane's share around it (a quarter of the two quads it touches, both sides)
      const w = len3(sub3(rays[b][j], rays[b + 1][j]))
      const h = len3(sub3(rays[b][j], rays[b][j - 1])) + len3(sub3(rays[b + 1][j], rays[b + 1][j - 1]))
      points.push({
        id,
        at: at(id).map((x) => +x.toFixed(4)),
        tissue: 'patagium',
        mass: +max(0.05, areal * 0.5 * w * h * 0.5).toFixed(3),
      })
      row.push(id)
      link(id, A[j])
      link(id, B[j])
      if (j > 1) {
        link(id, row[j - 2])
        // shear: across the quad to the level before
        link(id, A[j - 1])
        link(id, B[j - 1])
        triangles.push(
          [A[j - 1], A[j], id],
          [A[j - 1], id, row[j - 2]],
          [row[j - 2], id, B[j]],
          [row[j - 2], B[j], B[j - 1]],
        )
      } else {
        link(id, A[0])
        triangles.push([A[0], A[1], id], [A[0], id, B[1]])
      }
    }
    nodes.push(row)
  }
  return { points, constraints, nodes, anchors, triangles }
}

/**
 * Lift coefficient of a cambered membrane: a slope of 2 pi from the zero-lift angle (camber), capped at clMax past
 * the stall and falling to flat-plate values beyond it (aero { slope, camber, clMax, stall }).
 */
export function liftCoefficient(
  alpha,
  { slope = 2 * PI, camber = 0.08, clMax = 1.6, stall = 0.3 } = {},
) {
  const a = alpha + camber
  const lin = slope * a
  if (abs(alpha) <= stall) return clamp(lin, -clMax, clMax)
  // past the stall: blend to a flat plate's normal force share (sin 2a)
  const over = min(1, (abs(alpha) - stall) / 0.35)
  return (1 - over) * clamp(lin, -clMax, clMax) + over * sin(2 * a)
}

/** Normal-force coefficient of a thin cambered membrane at angle of attack alpha (radians; flat plate past stall). */
export const normalCoefficient = (alpha, slope = 2 * PI, cmax = 1.8) => {
  const s = sin(alpha)
  return (slope * s) / (1 + (slope / cmax) * abs(s))
}

/**
 * The two wings of a flier as one simulation. spec (a species' wing section, see src/worlds/squibb-body.js):
 *   joints { elev, sweep, pron, fold: { rest, lo, hi } } (radians), limits { k, c } (soft limit stiffness and
 *   damping per unit inertia), damping (joint damping per unit inertia, 1/s), muscles [{ name, arms: { joint: m },
 *   fmax, optimal, slack, vmax, origin, insertion, via?, radius, pattern: { on, off, gain, tone }, tensor? }],
 *   masses (point masses on the bones, by station), membrane { areal, pretension, tissue }, aero { rho, cd0, slope,
 *   cmax }, cpg { beat (Hz at full power), coupling (1/s), feedback }, activation [rise, fall] (s), substeps (per s),
 *   fiction { stress } (the muscle stress multiplier the flight needs: honest, reported).
 * geometry (the species' skin rig): rest() -> rays [ray][station] of the left wing (body frame) at rest;
 *   place(side, q, lag, signals) -> { S, R, local } (shoulder, rotation, wing-local stations: names -> [x, y, z] and
 *   rays) so that a station's body point is S + R local. Both wings are solved as left wings (the right one
 *   mirrored in x), so one soft model with two instances carries them.
 * fat [{ name, at (body point, left side), radii }]: pads on the trunk (they lag the trunk's heave).
 * Returns { step(dt, demand, signals), wings: [left, right], inspect(), soft, ... }.
 */
export function createWings(spec, geometry, { fat = [] } = {}) {
  const sides = [1, -1]
  const rest = geometry.rest()
  // the soft layer: muscle bellies on tendons (as anatomy.js softLayer), fat pads, the membrane; one model, two
  // instances (left, right in the left wing's frame)
  const restPlace = geometry.place(1, jointRest(spec), [0, 0, 0], {})
  const bodyAt = (p) => add3(restPlace.S, mulM(restPlace.R, p))
  const muscles = spec.muscles.map((m) => {
    const o = pointOf(m.origin, restPlace, bodyAt),
      i = pointOf(m.via ?? m.insertion, restPlace, bodyAt)
    return { ...m, o, i, shape: m.radius > 0, fibre: m.optimal, slack: m.slack }
  })
  const fats = fat.map((f) => ({
    ...f,
    home: f.at.slice(),
    mass: 920 * (4 / 3) * PI * f.radii[0] * f.radii[1] * f.radii[2],
  }))
  const layer = softLayer(
    { tissueRate: spec.tissueRate ?? 1, softSubsteps: spec.softSubsteps ?? 6 },
    muscles,
    fats,
  )
  const mem = membraneLayer(rest, { areal: spec.membrane.areal, pretension: spec.membrane.pretension })
  layer.tissues.patagium = { ...spec.membrane.tissue }
  layer.points.push(...mem.points)
  layer.constraints.push(...mem.constraints)
  layer.notes =
    "Both wings in the left wing's frame (instance 0 left, 1 right mirrored in x). Muscle bellies on tendons, fat pads on soft links, the patagium as links of the patagium tissue between the digit stations (kinematic) and free nodes."
  const model = compileSoft(layer, { tier: 'cpu' })
  const xp = new SoftXpbd(model, { instances: 2 })
  const ix = (id) => model.index.get(id)
  for (const m of muscles) {
    if (!m.shape) continue
    m.anchors = [ix(m.name + '.origin'), ix(m.name + '.insertion'), ix(m.name + '.guide')]
    m.belly = ix(m.name)
  }
  for (const f of fats) {
    f.anchor = ix(f.name + '.home')
    f.particle = ix(f.name)
  }
  const memAnchor = mem.anchors.map((row) => row.map(ix))
  const memNode = mem.nodes.map((row) => row.map(ix))
  const tris = mem.triangles.map((t) => t.map(ix))
  const isFree = new Set(memNode.flat())
  // the membrane links whose rest the tensor muscles shorten (all of them, by the tensor's activation)
  const linkRest = []
  for (let c = 0; c < model.count; c++)
    if (
      model.conU[c * 24] === 0 &&
      (isFree.has(model.conU[c * 24 + 1]) || isFree.has(model.conU[c * 24 + 2]))
    )
      linkRest.push([c, model.conF[c * 24 + 8]])

  const J = WING_JOINTS
  // each muscle's reflex gain: its main joint's (the joint of its largest arm)
  for (const m of muscles) {
    const main = Object.entries(m.arms).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]?.[0]
    m.main = main ?? null
  }
  const wings = sides.map((side) => ({
    side,
    q: Object.fromEntries(J.map((j) => [j, spec.joints[j].rest])),
    w: Object.fromEntries(J.map((j) => [j, 0])),
    torque: Object.fromEntries(J.map((j) => [j, 0])),
    aero: Object.fromEntries(J.map((j) => [j, 0])),
    inertia: Object.fromEntries(J.map((j) => [j, 1])),
    phase: side > 0 ? 0 : 0.02,
    lag: [0, 0, 0],
    lift: 0,
    thrust: 0,
    drag: 0,
    muscles: muscles.map((m) => ({
      m,
      a: m.pattern?.tone ?? 0.03,
      u: 0,
      l: 1,
      v: 0,
      force: 0,
      length: 0,
      rest: 0,
    })),
    place: null,
    stations: null,
    forces: new Float64Array(model.n * 3),
  }))
  const k = 0
  let time = 0,
    heave = 0,
    heaveV = 0,
    liftMean = null

  // muscle-tendon length from the joint angles: L = L0 - sum(arm * (q - rest))
  function mtLength(m, q) {
    let L = m.optimal + m.slack
    for (const j in m.arms) L -= m.arms[j] * (q[j] - spec.joints[j].rest)
    return L
  }
  for (const w of wings) for (const s of w.muscles) s.rest = mtLength(s.m, w.q)

  // the wing's stations in the body: the local stations (fold, lag) once a frame, the shoulder's turn every substep
  function placeWing(w, signals, full = true) {
    if (full || !w.local) {
      w.place = geometry.place(1, w.q, w.lag, signals, w.side)
      w.local = w.place.local
    } else {
      const f = geometry.frame(1, w.q, signals, w.side)
      w.place = { ...w.place, S: f.S, R: f.R, euler: f.euler }
    }
    const { S, R } = w.place
    const local = w.local
    w.stations ??= {}
    for (const name in local.points) w.stations[name] = add3(S, mulM(R, local.points[name]))
    w.rays = local.rays.map((ray) => ray.map((p) => add3(S, mulM(R, p))))
    // the axes of the shoulder's three turns (left-wing frame): elevation about Ry Rx z, pronation about Ry x,
    // sweep about -y; the fold turns the hand about the forearm's normal (an approximate axis for the inertia)
    const { rx, ry } = w.place.euler
    const Ry = eulerYXZ(0, ry, 0),
      RyRx = eulerYXZ(rx, ry, 0)
    w.axes = { elev: mulM(RyRx, [0, 0, 1]), pron: mulM(Ry, [1, 0, 0]), sweep: [0, -1, 0] }
    const st = w.stations
    w.axes.fold = unit3(cross3(sub3(st.wrist, st.elbow), sub3(st.elbow, st.shoulder)))
  }

  // point masses of the wing: humerus, forearm, the digits and the membrane's nodes (by their share)
  function massPoints(w) {
    const st = w.stations
    const pts = [
      [lerp3(st.shoulder, st.elbow, 0.45), spec.masses.arm],
      [lerp3(st.elbow, st.wrist, 0.45), spec.masses.forearm],
    ]
    const perRay = spec.masses.digits / (w.rays.length - 1)
    for (let r = 0; r + 1 < w.rays.length; r++)
      pts.push([lerp3(w.rays[r][0], w.rays[r][w.rays[r].length - 1], 0.45), perRay])
    return pts
  }

  // aerodynamics on the membrane's triangles: the panel's normal force from the air relative to it (free stream
  // from the flight speed, minus the panel's own velocity from the joint rates); torques about the shoulder;
  // each triangle's force shared over its three corners (free nodes take it as an impulse in the soft solver)
  function aerodynamics(w, demand, wantForces) {
    const { rho, cd0, slope, cmax } = spec.aero
    const air = [0, 0, -(demand.speed ?? 0)]
    const S = w.stations.shoulder
    const omega = add3(
      add3(scl3(w.axes.elev, w.w.elev), scl3(w.axes.sweep, w.w.sweep)),
      scl3(w.axes.pron, w.w.pron),
    )
    const M = [0, 0, 0]
    let lift = 0,
      thrust = 0,
      liftZ = 0,
      thrustY = 0
    if (wantForces) w.forces.fill(0)
    // a free node rides between its two digits, displaced by the membrane's billow of the last frame (kept in the
    // wing's own frame), so the panels turn with the bones inside a frame
    const pos = (i) => (isFree.has(i) ? nodePos(w, i) : anchorPos(w, i))
    for (const t of tris) {
      const a = pos(t[0]),
        b = pos(t[1]),
        c = pos(t[2])
      const cr = cross3(sub3(b, a), sub3(c, a))
      const area2 = len3(cr)
      if (area2 < 1e-9) continue
      let nrm = scl3(cr, 1 / area2)
      if (nrm[1] < 0) nrm = scl3(nrm, -1)
      const ctr = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]
      const r = sub3(ctr, S)
      const vPanel = cross3(omega, r)
      const rel = sub3(air, vPanel)
      const speed = len3(rel)
      if (speed < 1e-6) continue
      // blade element: lift square to the relative air in the plane of the air and the normal, drag along the air
      const e = scl3(rel, 1 / speed)
      const sa = clamp(dot3(e, nrm), -1, 1)
      const alpha = Math.asin(sa)
      const q = 0.5 * rho * speed * speed * 0.5 * area2
      const cl = liftCoefficient(alpha, spec.aero)
      const cd = cd0 + spec.aero.k * cl * cl + spec.aero.stallDrag * max(0, abs(alpha) - spec.aero.stall)
      let up = sub3(nrm, scl3(e, sa))
      const ul = len3(up)
      up = ul > 1e-9 ? scl3(up, 1 / ul) : nrm
      const F = add3(scl3(up, q * abs(cl) * Math.sign(cl)), scl3(e, q * cd))
      const m = cross3(r, F)
      M[0] += m[0]
      M[1] += m[1]
      M[2] += m[2]
      lift += F[1]
      thrust += F[2]
      // the first moments for the pitch: the lift's centre is liftZ / lift; the pitching moment about a centre of
      // mass c (nose up +) is liftZ - c.z lift + c.y thrust - thrustY (docs/squibb-anatomy-20261215.md section 9)
      liftZ += F[1] * ctr[2]
      thrustY += F[2] * ctr[1]
      if (wantForces)
        for (const i of t) {
          w.forces[i * 3] += F[0] / 3
          w.forces[i * 3 + 1] += F[1] / 3
          w.forces[i * 3 + 2] += F[2] / 3
        }
    }
    for (const j of ['elev', 'sweep', 'pron']) w.aero[j] = dot3(M, w.axes[j])
    w.aero.fold = 0.15 * dot3(M, w.axes.fold)
    w.lift = lift
    w.thrust = thrust
    w.liftZ = liftZ
    w.thrustY = thrustY
  }
  function nodePos(w, i) {
    const [b, j] = nodeName.get(i)
    const mid = lerp3(w.rays[b][j], w.rays[b + 1][j], 0.5)
    const off = w.billow?.get(i)
    return off ? add3(mid, mulM(w.place.R, off)) : mid
  }
  function anchorPos(w, i) {
    const name = anchorName.get(i)
    return w.rays[name[0]][name[1]]
  }
  const anchorName = new Map()
  const nodeName = new Map()
  memNode.forEach((row, b) => row.forEach((i, j) => nodeName.set(i, [b, j + 1])))
  memAnchor.forEach((row, r) =>
    row.forEach((i, j) => (anchorName.has(i) ? null : anchorName.set(i, [r, j]))),
  )

  // inertia about each axis from the point masses (the membrane's nodes included)
  function inertia(w) {
    const S = w.stations.shoulder
    const pts = massPoints(w)
    for (const row of memNode) for (const i of row) pts.push([nodePos(w, i), 1 / model.pos[i * 4 + 3]])
    for (const j of J) {
      const ax = w.axes[j]
      const origin = j === 'fold' ? w.stations.elbow : S
      let I = 0
      for (const [p, m] of pts) {
        if (
          j === 'fold' &&
          dot3(sub3(p, w.stations.wrist), sub3(w.stations.wrist, w.stations.elbow)) < -1
        )
          continue
        const r = sub3(p, origin)
        const along = dot3(r, ax)
        I += m * max(0, dot3(r, r) - along * along)
      }
      w.inertia[j] = max(1, I)
    }
  }
  function gravityTorque(w) {
    const S = w.stations.shoulder
    const M = [0, 0, 0]
    for (const [p, m] of massPoints(w)) {
      const t = cross3(sub3(p, S), [0, -m * G, 0])
      M[0] += t[0]
      M[1] += t[1]
      M[2] += t[2]
    }
    return M
  }

  // the pattern generator: one phase per wing (0 at the top of the stroke), coupled; frequency and drive from the
  // demand (power 0..1, bank: the outer wing of a turn beats harder); a little sensory feedback from the elevation
  function cpg(w, other, demand, h) {
    const power = clamp(demand.power ?? 0.5, 0, 1)
    const f = spec.cpg.beat * (0.55 + 0.45 * power) * (demand.airborne ?? 1)
    const pull = spec.cpg.coupling * sin(TAU * (other.phase - w.phase))
    const lo = spec.joints.elev.lo,
      hi = spec.joints.elev.hi
    const mid = 0.5 * (lo + hi)
    const measured = atan2(-w.w.elev / (TAU * max(0.2, f)), w.q.elev - mid) / TAU
    const feed = spec.cpg.feedback * sin(TAU * (measured - w.phase))
    w.phase = (((w.phase + h * (f + pull / TAU + feed / TAU)) % 1) + 1) % 1
    w.freq = f
    return power
  }
  // excitation: tone, the CPG's burst scaled by the drive, and a stretch reflex about the posture's set point (the
  // lambda model, Feldman 1986: a muscle is excited when it is longer than its threshold, the length it has at the
  // posture the pattern generator holds); so the beat is the bursts' work and the posture the reflexes'
  function excite(w, demand, power, h) {
    const bank = (demand.bank ?? 0) * w.side
    // the outer wing of a turn (bank to the right: the left wing) beats harder
    const air = demand.airborne ?? 1
    const drive = (0.3 + 0.7 * power) * (1 + 0.35 * clamp(bank, -1, 1)) * air
    const target = setPoint(w, demand, power)
    w.target = target
    const [rise, fall] = spec.activation
    for (const s of w.muscles) {
      const pat = s.m.pattern
      let u = pat.tone ?? 0.03
      if (pat.gain) u += drive * pat.gain * burst(w.phase, pat.on, pat.off, pat.ramp ?? 0.08)
      if (pat.hold) u += pat.hold * air
      const lam = (mtLength(s.m, target) - s.m.slack) / s.m.optimal
      const main = s.m.main
      if (main)
        u +=
          spec.reflex[main] * max(0, s.l - lam) +
          (spec.reflexRate?.[main] ?? 0) * max(0, s.v) * (s.l > lam ? 1 : 0)
      s.u = clamp(u, 0, 1)
      s.a += ((s.u - s.a) * h) / (s.u > s.a ? rise : fall)
    }
  }
  // the posture the reflexes hold (the beat oscillates about it): the incidence rises as the air slows (lift
  // ~ speed^2), the wings fold a little when gliding slowly
  function posture(demand) {
    const p = spec.posture
    const V = max(4, demand.speed ?? 0)
    const pron = clamp(
      p.pron + p.incidence * (1 - (p.speed * p.speed) / (V * V)),
      spec.joints.pron.lo,
      spec.joints.pron.hi,
    )
    return { elev: p.elev, sweep: p.sweep, pron, fold: p.fold }
  }
  // the moving set point (the equilibrium-point view of rhythmic movement, Feldman 1986; Latash 2010): the pattern
  // generator does not send torques, it moves the reflexes' threshold along the stroke. Elevation swings about the
  // posture with an amplitude that grows with power; the pronation leads it by a quarter beat (nose down through
  // the downstroke, feathered on the upstroke) - the muscles and the air decide how closely the wing follows
  function setPoint(w, demand, power) {
    const base = posture(demand)
    const st = spec.stroke
    if (!st) return base
    const air = demand.airborne ?? 1
    // the set point leads the phase by the limb's lag (the wing is heavy; a muscle-driven joint follows its
    // threshold about a quarter beat late), so that the wing itself - not its command - is at the top at phase 0
    let ph = w.phase + (st.ahead ?? 0)
    // the downstroke's share of the cycle (st.down, 0.5 for a sine): each half of the stroke runs at its own
    // constant rate, so the wing's speed is continuous (zero at both turns) and peaks once in each half; birds and
    // bats: 55 to 60 % down (docs/squibb-anatomy-20261215.md 10.5: a cosine warp made a mid-downstroke stutter)
    if (st.down && st.down !== 0.5) ph = strokeWarp(ph, st.down)
    const c = Math.cos(TAU * ph),
      s = Math.sin(TAU * ph)
    const A = (st.elev[0] + (st.elev[1] - st.elev[0]) * power) * air
    const P = (st.pron[0] + (st.pron[1] - st.pron[0]) * power) * air
    const F = (st.fold ?? 0) * air
    const lim = spec.joints
    return {
      elev: clamp(base.elev + A * c, lim.elev.lo, lim.elev.hi),
      sweep: base.sweep + (st.sweep ?? 0) * air * c,
      pron: clamp(base.pron + P * Math.sin(TAU * (ph + (st.lead ?? 0))), lim.pron.lo, lim.pron.hi),
      // the hand flexes on the upstroke (bats and birds both shorten the wing to raise it)
      fold: clamp(base.fold + F * max(0, -s), lim.fold.lo, lim.fold.hi),
    }
  }
  function muscleTorques(w) {
    const T = Object.fromEntries(J.map((j) => [j, 0]))
    const stress = spec.fiction?.stress ?? 1
    for (const s of w.muscles) {
      const m = s.m
      const L = mtLength(m, w.q)
      // fibre length over optimal; lengthening velocity in optimal lengths a second over vmax
      let Ld = 0
      for (const j in m.arms) Ld -= m.arms[j] * w.w[j]
      s.l = (L - m.slack) / m.optimal
      s.v = Ld / (m.vmax * m.optimal)
      s.length = L
      const f = s.a * forceLength(s.l) * forceVelocity(clamp(s.v, -1, 1)) + forcePassive(s.l)
      s.force = stress * m.fmax * f
      for (const j in m.arms) T[j] += m.arms[j] * s.force
    }
    return T
  }

  /**
   * One frame. demand: { power 0..1, speed (m/s), bank (rad, + right wing down), airborne 0..1 } (from a flight
   * model: src/engine/characters/wing.js demandOf). signals: the skin's channels (the shoulder's place).
   */
  function step(dt, demand = {}, signals = {}) {
    if (!(dt > 0)) return
    dt = min(dt, 1 / 20)
    const n = max(1, Math.ceil(dt * spec.substeps))
    const h = dt / n
    // the stations placed at the end of the last frame stand for this frame's start (the joints have not moved)
    for (const w of wings) placeWing(w, signals, !w.local)
    for (const w of wings) inertia(w)
    for (let s = 0; s < n; s++) {
      time += h
      for (const [i, w] of wings.entries()) {
        const power = cpg(w, wings[1 - i], demand, h)
        excite(w, demand, power, h)
      }
      for (const w of wings) {
        placeWing(w, signals, false)
        aerodynamics(w, demand, s === n - 1)
        const Tm = muscleTorques(w)
        const Tg = gravityTorque(w)
        for (const j of J) {
          const lim = spec.joints[j]
          const I = w.inertia[j]
          let tq = Tm[j] + w.aero[j] + (j === 'fold' ? 0 : dot3(Tg, w.axes[j]))
          // soft limits (ligaments): a spring and damper past each limit, per unit inertia
          const q = w.q[j]
          if (q > lim.hi) tq -= I * (spec.limits.k * (q - lim.hi) + spec.limits.c * max(0, w.w[j]))
          if (q < lim.lo) tq -= I * (spec.limits.k * (q - lim.lo) + spec.limits.c * min(0, w.w[j]))
          w.torque[j] = tq
          // joint damping, implicit
          const damp = spec.damping[j] ?? spec.damping.default
          w.w[j] = (w.w[j] + (h * tq) / I) / (1 + h * damp)
          w.q[j] += h * w.w[j]
        }
      }
    }
    // the trunk heaves with the lift's ripple about its mean (the flight model carries the mean): fat lags it
    const L = wings[0].lift + wings[1].lift
    liftMean = liftMean == null ? L : liftMean + (L - liftMean) * (1 - exp(-dt / 1.2))
    const mass = spec.bodyMass
    heaveV += ((L - liftMean) / mass - 2 * heaveV - 4 * heave) * dt
    heave += heaveV * dt
    // the soft layer: bone anchors (muscle ends, guides), fat homes, the digit stations; then the air on the nodes
    for (const w of wings) {
      const kk = w.side > 0 ? 0 : 1
      placeWing(w, signals)
      for (const s of w.muscles) {
        const m = s.m
        if (!m.shape) continue
        const o = pointOn(m.origin, w),
          i = pointOn(m.via ?? m.insertion, w)
        const mid = lerp3(o, i, 0.5)
        // the guide is lifted off the line as the belly thickens (it fires and shortens)
        const thick = m.radius * min(1.35, sqrt(1 / max(0.3, s.l)) * (1 + 0.18 * s.a))
        s.thick = thick
        const out = m.outward ? unit3(pointDir(m.outward, w)) : [0, 0, 0]
        const g = add3(mid, scl3(out, 0.45 * (thick - m.radius)))
        xp.setPose(m.anchors[0], o[0], o[1] + heave, o[2], kk)
        xp.setPose(m.anchors[1], i[0], i[1] + heave, i[2], kk)
        xp.setPose(m.anchors[2], g[0], g[1] + heave, g[2], kk)
      }
      for (const f of fats) xp.setPose(f.anchor, f.home[0], f.home[1] + heave, f.home[2], kk)
      memAnchor.forEach((row, r) =>
        row.forEach((i, j) =>
          j === 0 && r > 0 ? null : xp.setPose(i, w.rays[r][j][0], w.rays[r][j][1], w.rays[r][j][2], kk),
        ),
      )
      // the tensor muscles (plagiopatagiales) shorten the membrane's links: a tauter, flatter sail
      const tensor = w.muscles.filter((s) => s.m.tensor).reduce((a, s) => max(a, s.a), 0)
      if (kk === 0)
        for (const [c, r0] of linkRest) model.conF[c * 24 + 8] = r0 * (1 - spec.membrane.tensor * tensor)
    }
    // the air's load on the free nodes: an impulse over the frame (the solver's velocity is P - Q)
    const S = model.substeps,
      hs = dt / S
    for (const w of wings) {
      const kk = w.side > 0 ? 0 : 1
      const o4 = kk * model.n * 4
      for (const i of isFree) {
        const inv = model.pos[i * 4 + 3]
        for (let c = 0; c < 3; c++) xp.P[o4 + i * 4 + c] += w.forces[i * 3 + c] * inv * dt * hs
      }
    }
    xp.step(dt)
    for (const w of wings) {
      const o4 = (w.side > 0 ? 0 : 1) * model.n * 4
      w.billow ??= new Map()
      for (const i of isFree) {
        const [b, j] = nodeName.get(i)
        const mid = lerp3(w.rays[b][j], w.rays[b + 1][j], 0.5)
        w.billow.set(
          i,
          mulMT(w.place.R, sub3([xp.P[o4 + i * 4], xp.P[o4 + i * 4 + 1], xp.P[o4 + i * 4 + 2]], mid)),
        )
      }
    }
    // the hand's digits bend under the membrane's load (bats' distal phalanges are soft): the trailing nodes'
    // mean displacement from their rest place, in the wing's own frame, is the skin's tip lag
    for (const w of wings) {
      const kk = w.side > 0 ? 0 : 1
      const o4 = kk * model.n * 4
      let d = [0, 0, 0],
        count = 0
      for (const row of memNode) {
        const i = row[row.length - 1]
        const r = memNode.indexOf(row)
        const home = lerp3(w.rays[r][row.length], w.rays[r + 1][row.length], 0.5)
        d = add3(d, sub3([xp.P[o4 + i * 4], xp.P[o4 + i * 4 + 1], xp.P[o4 + i * 4 + 2]], home))
        count++
      }
      d = scl3(d, 1 / count)
      const local = mulMT(w.place.R, d)
      const target = local.map((x) =>
        clamp(spec.membrane.lagGain * x, -spec.membrane.lagMax, spec.membrane.lagMax),
      )
      // the skin's tip lag follows the cloth through a low pass (lagRate, 1/s): faster, it carries the cloth's own
      // ripples (two or three a beat) and the tip flicks twice a stroke
      for (let c = 0; c < 3; c++)
        w.lag[c] += (target[c] - w.lag[c]) * (1 - exp(-dt * (spec.membrane.lagRate ?? 12)))
    }
  }

  // a point given on a bone ({ frame: 'trunk', p } or { frame: 'wing', station, toward?, t?, off? }) in the body
  function pointOn(at, w) {
    if (at.frame === 'trunk') return at.p.slice()
    const st = w.stations
    const a = st[at.station]
    const b = at.toward ? st[at.toward] : a
    const base = lerp3(a, b, at.t ?? 0)
    if (!at.off) return base
    return add3(base, mulM(w.place.R, at.off))
  }
  function pointDir(d, w) {
    return d.frame === 'trunk' ? d.v : mulM(w.place.R, d.v)
  }
  function pointOf(at, place, bodyAt) {
    if (at.frame === 'trunk') return at.p.slice()
    const L = place.local.points
    const base = lerp3(L[at.station], at.toward ? L[at.toward] : L[at.station], at.t ?? 0)
    return bodyAt(at.off ? add3(base, at.off) : base)
  }

  for (const w of wings) placeWing(w, {})
  return {
    spec,
    wings,
    model,
    layer,
    xp,
    membrane: { anchors: memAnchor, nodes: memNode, triangles: tris, isFree },
    muscles,
    fat: fats,
    get time() {
      return time
    },
    get heave() {
      return heave
    },
    step,
    pointOn,
    /** The air's load on the left wing held still at joint angles q (lift, thrust in N; torques in N m by joint). */
    probe(q, demand, rates = null) {
      const w = wings[0]
      const keep = { q: { ...w.q }, w: { ...w.w } }
      Object.assign(w.q, q)
      for (const j of J) w.w[j] = rates?.[j] ?? 0
      placeWing(w, {}, true)
      aerodynamics(w, demand, false)
      const out = {
        lift: w.lift,
        thrust: w.thrust,
        torque: { ...w.aero },
        gravity: Object.fromEntries(J.map((j) => [j, dot3(gravityTorque(w), w.axes[j])])),
      }
      Object.assign(w.q, keep.q)
      Object.assign(w.w, keep.w)
      placeWing(w, {}, true)
      return out
    },
    /** Belly, fat or membrane node position (left-wing frame) of an instance: 0 left, 1 right. */
    soft(id, kk, out = [0, 0, 0]) {
      return xp.get(typeof id === 'number' ? id : ix(id), out, kk)
    },
    /** The membrane's area (m^2) of one wing now (both sides of the panels counted once). */
    area(kk = 0) {
      let A = 0
      const w = wings[kk]
      const pos = (i) => (isFree.has(i) ? nodePos(w, i) : anchorPos(w, i))
      for (const t of tris)
        A += 0.5 * len3(cross3(sub3(pos(t[1]), pos(t[0])), sub3(pos(t[2]), pos(t[0]))))
      return A
    },
  }
}

/** The rest angles of a wing's joints. */
export function jointRest(spec) {
  return Object.fromEntries(WING_JOINTS.map((j) => [j, spec.joints[j].rest]))
}

/**
 * A flight model's state as the wing's demand. Takes the rooftop flyer (src/engine/characters/flyer.js:
 * { power, air (speed), bank }) or a route sample (src/worlds/sky-route.js: { power, air (0..1 airborne), bank,
 * speed? }); speed falls back to `cruise`.
 */
export function demandOf(f, cruise = 22) {
  if (!f) return { power: 0, speed: 0, bank: 0, airborne: 0 }
  const flyer = f.wing != null && f.v != null
  return {
    power: clamp(f.power ?? 0.5, 0, 1),
    speed: flyer ? f.air : (f.speed ?? cruise * (f.air ?? 1)),
    bank: f.bank ?? 0,
    airborne: flyer ? 1 : clamp(f.air ?? 1, 0, 1),
  }
}
