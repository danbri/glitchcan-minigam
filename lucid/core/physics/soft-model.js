// The soft-body section of a Lucid model (`physics.soft` in scene JSON, `(physics :soft (map ...))` in the
// S-expression form) and its compiler to flat tables. The same tables drive the WebGPU compute solver
// (xpbd-gpu.js, SoftSolverGPU) and the CPU solver (lucidleangoose/src/engine/characters/xpbd.js, SoftXpbd):
// one description, two back ends. No three.js, no DOM: Node tests run it.
//
// A description (all lengths in metres, masses in kg, forces in N, times in s):
//   tissues:  { name: { density, compliance | hz, zeta | damping, drag, cd } }   (merged over TISSUES)
//   medium:   { gravity:[x,y,z], fluid:{ density } | null, ground: y | null, surface: y | null }
//   substeps: soft substeps per frame
//   activation: [rise, fall] time constants of muscle activation
//   points:   [{ id, at:[x,y,z], tissue, mass | volume, area, radius, pose:true (kinematic, set by the host) }]
//   constraints: [
//     { type:'distance', a, b, tissue | compliance, rest?, span:[c, d, f]? }   rest = f |c - d| when span is given
//     { type:'spring', a, b, tissue }                    zero rest length, compliance 1 / (m w^2) of the tissue's hz
//     { type:'socket', joint:'ball'|'hinge'|'saddle', bones:[a, b, c], side:[d, e?], axis:[x,y,z]?,
//       cone?, range?:[lo, hi], range2?:[lo, hi], twist?:[lo, hi], tissue | compliance }
//     { type:'muscle', a, b, fmax, optimal?, slack?, vmax?, drive:'host' | { pulse:{ hz, duty, phase } },
//       body?, azimuth?, steer? }
//     { type:'cluster', points:[...], tissue | compliance }          shape matching (fat, flesh, mesoglea recoil)
//     { type:'volume', triangles:[[a, b, c], ...], tissue | compliance }   a closed surface keeps its volume
//   ]
//   bodies:   generators expanded into points and constraints (see `bell` below: a boneless hydrostat)
//   skin:     [{ shape, kind:'point', point } | { shape, kind:'taper', a, b, r:[r1, r2] } | { shape, kind:'bell', a, b, c, d } |
//              { shape, kind:'sweep', a, b, c, ends? } |
//              { shape, kind:'membrane', a, b, c, r:[thickness] }]   field primitives by node id
//
// Parallel scheme: greedy graph colouring. Two constraints that move the same dynamic point get different
// colours; the GPU solves one colour per dispatch (Gauss-Seidel between colours, parallel inside a colour and
// across characters). Kinematic points (pose) are not moved, so they do not join constraints. Why not Jacobi:
// docs/gpu-soft-physics-20261215.md, section 3.

const { sqrt, hypot, PI, max, min, abs, atan2, cos, sin } = Math

/** Constraint kinds (the first word of a constraint record). */
export const SOFT = Object.freeze({ DISTANCE: 0, MUSCLE: 1, SOCKET: 2, CLUSTER: 3, VOLUME: 4 })
/** Socket kinds. */
export const JOINT = Object.freeze({ ball: 0, hinge: 1, saddle: 2 })
/** Words per constraint record: 8 u32 then 16 f32 (96 bytes, the WGSL struct Con). */
export const CON_U = 8,
  CON_F = 16,
  CON_BYTES = 96
/** Skin kinds. */
export const SKIN = Object.freeze({ point: 0, taper: 1, membrane: 2, bell: 3, sweep: 4 })
export const NONE = 0xffffffff

/** Default tissues. hz and zeta: a point's natural frequency on its spring and damping ratio. */
export const TISSUES = Object.freeze({
  bone: Object.freeze({ density: 1900, compliance: 0 }),
  ligament: Object.freeze({ density: 1100, compliance: 1e-8 }),
  tendon: Object.freeze({ density: 1120, compliance: 1e-11 }),
  muscle: Object.freeze({ density: 1060, hz: 2.2, zeta: 0.55 }),
  fat: Object.freeze({ density: 920, hz: 0.9, zeta: 0.14 }),
  mesoglea: Object.freeze({ density: 1027, compliance: 2e-6, zeta: 0.4, hz: 1.2, cd: 1.1 }),
  tentacle: Object.freeze({ density: 1040, compliance: 1e-7, damping: 0.8, cd: 1.4 }),
})

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => {
  const l = hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

// ---- generators --------------------------------------------------------------------------------------------

/**
 * A boneless hydrostat: a medusa bell of mesoglea (two surfaces, exumbrella and subumbrella, closed at the
 * margin), a ring muscle on the subumbrella near the margin, oral arms and tentacles that trail in the water.
 * Point ids name generator coordinates as fractions, so a skin written for the CPU resolution resolves at the
 * GPU one: `bell.o{ring}.{seg}` (outer), `bell.i{ring}.{seg}` (inner), `bell.t{j}.{u}` (tentacle j at u).
 * resolution: { segments, rings, links } for the GPU tier, cpu: the same for the CPU tier.
 */
export function bellBody(spec, tier = 'gpu') {
  const id = spec.id ?? 'bell'
  const res = (tier === 'cpu' ? spec.cpu : null) ?? spec.resolution ?? {}
  const S = res.segments ?? 16,
    K = res.rings ?? 4,
    L = res.links ?? 8
  const R = spec.radius,
    H = spec.height,
    t = spec.thickness,
    sweep = spec.sweep ?? 1.75 // polar angle of the margin (rad): past 90 degrees the margin turns in
  const tissue = spec.tissue ?? 'mesoglea'
  const points = [],
    constraints = [],
    triangles = [],
    inner = [],
    cavity = []
  const name = (layer, k, s) => `${id}.${layer}${(k / K).toFixed(4)}.${(s / S).toFixed(4)}`
  const P = (layer, k, s) => (k === 0 ? `${id}.${layer}0` : name(layer, k, ((s % S) + S) % S))
  const cell = (2 * PI * R * R) / (S * K) // area share of a surface point
  const o = spec.origin ?? [0, 0, 0]
  const add = (pid, at, area) => points.push({ id: pid, at: [at[0] + o[0], at[1] + o[1], at[2] + o[2]], tissue, area, mass: cell * (t / 2) * (TISSUES[tissue]?.density ?? 1000), radius: 0.02 * R, body: id })
  for (const layer of ['o', 'i']) {
    const r = layer === 'o' ? R : R - t,
      h = layer === 'o' ? H : H - t
    const area = layer === 'o' ? cell : 0 // water drag on the exumbrella; the cavity water moves with the bell
    add(P(layer, 0), [0, h, 0], area / 2)
    for (let k = 1; k <= K; k++) {
      const th = (k / K) * sweep
      for (let s = 0; s < S; s++) {
        const ph = (s / S) * 2 * PI
        add(P(layer, k, s), [r * sin(th) * cos(ph), h * cos(th), r * sin(th) * sin(ph)], area)
      }
    }
  }
  const dist = (a, b, extra = {}) => constraints.push({ type: 'distance', a, b, tissue, ...extra })
  for (const layer of ['o', 'i']) {
    for (let s = 0; s < S; s++) {
      dist(P(layer, 0), P(layer, 1, s))
      for (let k = 1; k <= K; k++) {
        if (k < K) dist(P(layer, k, s), P(layer, k + 1, s))
        // the ring direction is softer, so the ring muscle can close the bell
        dist(P(layer, k, s), P(layer, k, s + 1), { compliance: (spec.ringCompliance ?? 4) * (TISSUES[tissue]?.compliance ?? 1e-6) })
        if (k < K) dist(P(layer, k, s), P(layer, k + 1, s + 1))
      }
    }
  }
  // thickness: each outer point to its inner partner, and a shear diagonal
  dist(P('o', 0), P('i', 0))
  for (let k = 1; k <= K; k++)
    for (let s = 0; s < S; s++) {
      dist(P('o', k, s), P('i', k, s))
      dist(P('o', k, s), P('i', k, s + 1))
    }
  // the closed mesoglea surface (outward normals): exumbrella, subumbrella reversed, margin band
  const tri = (a, b, c) => triangles.push([a, b, c])
  for (let s = 0; s < S; s++) {
    tri(P('o', 0), P('o', 1, s + 1), P('o', 1, s))
    tri(P('i', 0), P('i', 1, s), P('i', 1, s + 1))
    for (let k = 1; k < K; k++) {
      tri(P('o', k, s), P('o', k, s + 1), P('o', k + 1, s + 1))
      tri(P('o', k, s), P('o', k + 1, s + 1), P('o', k + 1, s))
      tri(P('i', k, s), P('i', k + 1, s + 1), P('i', k, s + 1))
      tri(P('i', k, s), P('i', k + 1, s), P('i', k + 1, s + 1))
    }
    tri(P('o', K, s), P('o', K, s + 1), P('i', K, s + 1))
    tri(P('o', K, s), P('i', K, s + 1), P('i', K, s))
  }
  constraints.push({ type: 'volume', triangles: triangles.slice(), tissue, compliance: spec.volumeCompliance ?? 1e-9 })
  // the cavity under the bell: the subumbrella seen from inside (normals into the cavity are outward of it)
  for (let s = 0; s < S; s++) {
    cavity.push([P('i', 0), P('i', 1, s + 1), P('i', 1, s)])
    for (let k = 1; k < K; k++) {
      cavity.push([P('i', k, s), P('i', k, s + 1), P('i', k + 1, s + 1)])
      cavity.push([P('i', k, s), P('i', k + 1, s + 1), P('i', k + 1, s)])
    }
    inner.push(P('i', K, s))
  }
  // elastic recoil: shape matching over each quarter of the bell (overlapping by one meridian)
  const quarters = spec.clusters ?? 4
  for (let q = 0; q < quarters; q++) {
    const members = new Set()
    const s0 = Math.floor((q * S) / quarters),
      s1 = Math.floor(((q + 1) * S) / quarters)
    for (let s = s0; s <= s1; s++)
      for (let k = 1; k <= K; k++) for (const layer of ['o', 'i']) members.add(P(layer, k, s))
    constraints.push({ type: 'cluster', points: [...members], tissue, compliance: spec.recoil ?? 2e-5 })
  }
  // the coronal muscle: circumferential contractile segments on the subumbrella's outer rings
  const muscleRings = spec.muscle?.rings ?? [K - 1, K]
  for (const k of muscleRings)
    for (let s = 0; s < S; s++)
      constraints.push({
        type: 'muscle',
        name: `${id}.m${k}.${s}`,
        a: P('i', k, s),
        b: P('i', k, s + 1),
        fmax: (spec.muscle?.fmax ?? 40) * (16 / S),
        drive: { pulse: spec.muscle?.pulse ?? { hz: 0.6, duty: 0.4, phase: 0 } },
        body: id,
        azimuth: ((s + 0.5) / S) * 2 * PI,
        steer: spec.muscle?.steer ?? 0.5,
      })
  // Trailing parts. Tentacles hang from the margin in groups (Chrysaora: 8 groups of 3), each a chain of L
  // links with a soft ball socket at its root (a cone about the bell's meridian) and bend links over two and
  // three links at the chords of an arc, so a slack tentacle curls and a pulled one straightens. Oral arms
  // are ribbons: two chains from the inner apex, joined across; the outer edge is longer than the inner (frill),
  // so it buckles into curtains as a real arm's frilled edge does.
  const pos = new Map(points.map((p) => [p.id, p.at]))
  const tent = spec.tentacles ?? {}
  const groups = tent.groups ?? 8,
    per = tent.perGroup ?? 1
  const nt = groups * per
  const tl = tent.length ?? 2 * R
  const curl = tent.curl ?? 0.3 // mean rest bend per link (rad) of the bend links
  for (let g = 0; g < groups; g++) {
    const s = Math.round((g * S) / groups)
    const rid = P('o', K, s)
    const root = pos.get(rid)
    const phi = (s / S) * 2 * PI
    for (let k = 0; k < per; k++) {
      const j = g * per + k
      const side = per > 1 ? k / (per - 1) - 0.5 : 0
      const len = tl * (tent.spread ? 1 + tent.spread * side : 1)
      const link = len / L
      const turn = phi + side * 0.5 // the group fans out along the margin
      let prev = rid
      for (let i = 1; i <= L; i++) {
        const u = i / L
        const pid = `${id}.t${j}.${u.toFixed(4)}`
        // a loose helix sets which way each tentacle curls
        const hx = 0.06 * R * sin(u * 5 + j * 2.1),
          hz = 0.06 * R * cos(u * 5 + j * 2.1)
        points.push({
          id: pid,
          at: [root[0] + cos(turn) * 0.04 * R * u * 4 + hx, root[1] - len * u, root[2] + sin(turn) * 0.04 * R * u * 4 + hz],
          tissue: 'tentacle',
          mass: (tent.mass ?? 0.5) / L,
          area: (tent.area ?? 0.02) / L,
          radius: 0.01,
          body: id,
        })
        constraints.push({ type: 'distance', a: prev, b: pid, tissue: 'tentacle', rest: link })
        // chords over two and three links at the lengths of a circular arc (link * sin(k curl/2) / sin(curl/2)):
        // two alone allow a zigzag, so the tentacle would only wave; with three it must curl
        for (const k of [2, 3])
          if (i >= k) {
            const back = i === k ? rid : `${id}.t${j}.${((i - k) / L).toFixed(4)}`
            // the curl grows toward the tip (0.3 to 1.7 times curl), as a trailing tentacle's free end coils
            const c = curl * (0.3 + 1.4 * u)
            const rest = c > 1e-6 ? (link * sin((k * c) / 2)) / sin(c / 2) : k * link
            constraints.push({ type: 'distance', a: back, b: pid, compliance: tent.bendCompliance ?? 4e-5, rest })
          }
        prev = pid
      }
      constraints.push({
        type: 'socket',
        joint: 'ball',
        bones: [P('o', K - 1, s), rid, `${id}.t${j}.${(1 / L).toFixed(4)}`],
        side: [P('o', K, s + 1)],
        cone: spec.tentacleCone ?? 0.9,
        compliance: 1e-6,
      })
    }
  }
  const arms = spec.arms ?? {}
  const na = arms.count ?? 4
  const al = arms.length ?? 1.2 * R
  const [w0, w1] = arms.width ?? [0.08 * R, 0.25 * R]
  const frill = arms.frill ?? 1.3
  const apex = P('i', 0),
    a0 = pos.get(apex)
  for (let j = 0; j < na; j++) {
    const phi = ((j + 0.5) / na) * 2 * PI
    const dir = [cos(phi), 0, sin(phi)],
      tan = [-sin(phi), 0, cos(phi)]
    const spread = arms.spread ?? 0.3 * R
    const edge = (label, i) => (i === 0 ? apex : `${id}.${label}${j}.${(i / L).toFixed(4)}`)
    const at = (i, outer) => {
      const u = i / L,
        w = outer ? w0 + (w1 - w0) * u : 0
      return [a0[0] + spread * u * dir[0] + w * tan[0], a0[1] - al * u, a0[2] + spread * u * dir[2] + w * tan[2]]
    }
    for (let i = 1; i <= L; i++)
      for (const [label, outer] of [
        ['a', false],
        ['f', true],
      ])
        points.push({ id: edge(label, i), at: at(i, outer), tissue: 'tentacle', mass: (arms.mass ?? 1) / (2 * L), area: (arms.area ?? 0.05) / (2 * L), radius: 0.02, body: id })
    const len = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    for (let i = 1; i <= L; i++) {
      const A = at(i, false),
        B = at(i, true)
      constraints.push({ type: 'distance', a: edge('a', i - 1), b: edge('a', i), tissue: 'tentacle', rest: len(i === 1 ? a0 : at(i - 1, false), A) })
      constraints.push({ type: 'distance', a: edge('f', i - 1), b: edge('f', i), tissue: 'tentacle', rest: frill * len(i === 1 ? a0 : at(i - 1, true), B) })
      constraints.push({ type: 'distance', a: edge('a', i), b: edge('f', i), tissue: 'tentacle', rest: len(A, B) })
      if (i > 1) constraints.push({ type: 'distance', a: edge('a', i - 1), b: edge('f', i), compliance: 1e-5 })
    }
  }
  return {
    points,
    constraints,
    hydrostat: {
      id,
      cavity,
      margin: inner,
      apex: P('o', 0),
      leash: spec.leash ?? null,
      refill: spec.refill ?? 0.25,
      aperture: spec.aperture ?? 0.3,
      // Steering: the margin contracts harder on one side, which bends the jet (tan of the bend at full steer).
      deflect: spec.deflect ?? 0.6,
    },
  }
}

const GENERATORS = { bell: bellBody }

// ---- compile -----------------------------------------------------------------------------------------------

/**
 * Compile a description to flat tables. tier: 'gpu' or 'cpu' (generators choose their resolution).
 * Returns { n, ids, index, pos, prev, ptmpl, con (ArrayBuffer), conU, conF, colours, muscles, clusters,
 *           members, tris, bodies, anchors, skin, medium, substeps, activation, rest }.
 */
export function compileSoft(desc, { tier = 'gpu' } = {}) {
  const tissues = { ...TISSUES }
  for (const [k, v] of Object.entries(desc.tissues ?? {})) tissues[k] = { ...(TISSUES[k] ?? {}), ...v }
  const medium = {
    gravity: desc.medium?.gravity ?? [0, -9.81, 0],
    fluid: desc.medium?.fluid?.density ?? 0,
    ground: desc.medium?.ground ?? null,
    surface: desc.medium?.surface ?? null,
  }
  let points = [...(desc.points ?? [])]
  let cons = [...(desc.constraints ?? [])]
  const hydro = []
  for (const b of desc.bodies ?? []) {
    const gen = GENERATORS[b.type]
    if (!gen) throw Error('Unknown soft body generator ' + b.type)
    const out = gen(b, tier)
    points = points.concat(out.points)
    cons = cons.concat(out.constraints)
    if (out.hydrostat) hydro.push(out.hydrostat)
  }
  // Points: bodies of a hydrostat are kept contiguous (the volume constraint walks a range).
  const index = new Map()
  points.forEach((p, i) => {
    if (index.has(p.id)) throw Error('Duplicate soft point ' + p.id)
    index.set(p.id, i)
  })
  const at = (id) => {
    const i = index.get(id)
    if (i === undefined) throw Error('Unknown soft point ' + id)
    return i
  }
  const n = points.length
  const pos = new Float32Array(n * 4)
  const ptmpl = new Float32Array(n * 8) // per point: damping, drag, gravity scale, body; radius, 0, 0, 0
  const mass = new Float64Array(n)
  const bodyIndex = new Map(hydro.map((h, i) => [h.id, i]))
  const anchors = []
  points.forEach((p, i) => {
    const tis = tissues[p.tissue] ?? {}
    pos.set(p.at, i * 4)
    let m = p.mass ?? (p.volume != null ? p.volume * (tis.density ?? 1000) : 0)
    if (!p.pose && !(m > 0) && p.area) m = p.area * (p.thickness ?? 0.05) * (tis.density ?? 1000)
    if (p.pose) m = 0
    mass[i] = m
    pos[i * 4 + 3] = m > 0 ? 1 / m : 0
    if (p.pose) anchors.push({ id: p.id, i })
    const omega = 2 * PI * (tis.hz ?? 0)
    const damping = p.damping ?? tis.damping ?? (tis.zeta != null && omega ? 2 * tis.zeta * omega : 0)
    const rhoF = medium.fluid
    // quadratic drag per unit displacement: 0.5 rho Cd A / m (1/m); buoyancy in the gravity scale
    const drag = rhoF && m > 0 ? (0.5 * rhoF * (tis.cd ?? 1) * (p.area ?? 0)) / m : 0
    const gscale = rhoF && tis.density ? 1 - rhoF / tis.density : 1
    ptmpl.set([damping, drag, gscale, p.body != null && bodyIndex.has(p.body) ? bodyIndex.get(p.body) : -1, p.radius ?? 0], i * 8)
  })
  const P = (i) => [pos[i * 4], pos[i * 4 + 1], pos[i * 4 + 2]]
  const w = (i) => pos[i * 4 + 3]
  const compliance = (c) => c.compliance ?? tissues[c.tissue]?.compliance ?? 0

  // Records, each with the set of dynamic points it moves (for the colouring).
  const recs = []
  const muscles = [],
    clusters = [],
    members = [],
    tris = []
  for (const c of cons) {
    const u = new Uint32Array(CON_U).fill(NONE),
      f = new Float32Array(CON_F)
    let touch = []
    if (c.type === 'distance' || c.type === 'spring') {
      const a = at(c.a),
        b = at(c.b)
      u[0] = SOFT.DISTANCE
      u[1] = a
      u[2] = b
      if (c.type === 'spring') {
        const tis = tissues[c.tissue] ?? {}
        const m = w(a) && w(b) ? 1 / (w(a) + w(b)) : 1 / (w(a) || w(b) || 1)
        const omega = 2 * PI * (c.hz ?? tis.hz ?? 1)
        f[0] = 0
        f[1] = 1 / (m * omega * omega)
      } else {
        f[0] = c.rest ?? hypot(...sub(P(b), P(a)))
        f[1] = compliance(c)
      }
      if (c.span) {
        u[3] = at(c.span[0])
        u[4] = at(c.span[1])
        f[2] = c.span[2] ?? 1
      }
      touch = [a, b]
    } else if (c.type === 'muscle') {
      const a = at(c.a),
        b = at(c.b)
      const L0 = hypot(...sub(P(b), P(a)))
      u[0] = SOFT.MUSCLE
      u[1] = a
      u[2] = b
      u[6] = muscles.length
      const optimal = c.optimal ?? L0,
        slack = c.slack ?? 0
      f.set([c.fmax, optimal, slack, c.vmax ?? 3])
      const pulse = c.drive?.pulse
      muscles.push({
        name: c.name ?? `m${muscles.length}`,
        rest: L0,
        mode: pulse ? 1 : 0,
        hz: pulse?.hz ?? 0,
        duty: pulse?.duty ?? 0.5,
        phase: pulse?.phase ?? 0,
        azimuth: c.azimuth ?? 0,
        steer: c.steer ?? 0,
        body: c.body != null && bodyIndex.has(c.body) ? bodyIndex.get(c.body) : -1,
      })
      touch = [a, b]
    } else if (c.type === 'socket') {
      const [a, b, cc] = c.bones.map(at)
      const d = at(c.side[0])
      const e = c.side[1] != null ? at(c.side[1]) : NONE
      u[0] = SOFT.SOCKET
      u.set([a, b, cc, d, e, JOINT[c.joint ?? 'ball']], 1)
      // the joint frame in the parent's local frame: y the child's rest direction, x the hinge axis
      const F = parentFrame(P(a), P(b), P(d))
      const child = norm(sub(P(cc), P(b)))
      const yl = norm([dot(child, F[0]), dot(child, F[1]), dot(child, F[2])])
      let xl = c.axis ? norm(c.axis) : abs(yl[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]
      xl = norm(sub(xl, yl.map((v) => v * dot(xl, yl))))
      f.set(xl, 0)
      f.set(yl, 3)
      const cone = c.cone ?? PI
      const r1 = c.range ?? [-cone, cone],
        r2 = c.range2 ?? [-cone, cone]
      f[6] = c.joint === 'ball' || !c.joint ? cone : r1[0]
      f[7] = r1[1]
      f[8] = r2[0]
      f[9] = r2[1]
      f[10] = compliance(c)
      const tw = c.twist ?? [-PI, PI]
      f[11] = tw[0]
      f[12] = tw[1]
      f[13] = e === NONE ? 0 : twistAngle(P(a), P(b), P(cc), P(d), P(e))
      touch = [a, b, cc, d, ...(e === NONE ? [] : [e])]
    } else if (c.type === 'cluster') {
      const ids = c.points.map(at)
      let mt = 0
      const com = [0, 0, 0]
      for (const i of ids) {
        const m = w(i) ? 1 / w(i) : 0
        mt += m
        for (let k = 0; k < 3; k++) com[k] += m * pos[i * 4 + k]
      }
      for (let k = 0; k < 3; k++) com[k] /= mt || 1
      u[0] = SOFT.CLUSTER
      u[1] = clusters.length
      u[6] = members.length
      u[7] = ids.length
      for (const i of ids) members.push([pos[i * 4] - com[0], pos[i * 4 + 1] - com[1], pos[i * 4 + 2] - com[2], i])
      f[0] = compliance(c)
      clusters.push({ size: ids.length })
      touch = ids
    } else if (c.type === 'volume') {
      const list = c.triangles.map((t) => t.map(at))
      const ids = [...new Set(list.flat())]
      const lo = Math.min(...ids),
        hi = Math.max(...ids)
      u[0] = SOFT.VOLUME
      u[1] = lo
      u[2] = hi - lo + 1
      u[6] = tris.length
      u[7] = list.length
      for (const t of list) tris.push(t)
      f[0] = signedVolume(list, P)
      f[1] = compliance(c)
      touch = []
      for (let i = lo; i <= hi; i++) touch.push(i)
    } else throw Error('Unknown soft constraint ' + c.type)
    recs.push({ u, f, touch: touch.filter((i) => w(i) > 0), big: touch.length })
  }
  // Greedy colouring, the largest records first.
  const order = recs.map((_, i) => i).sort((x, y) => recs[y].big - recs[x].big || x - y)
  const used = Array.from({ length: n }, () => new Set())
  let ncol = 0
  for (const r of order) {
    const rec = recs[r]
    let c = 0
    while (rec.touch.some((i) => used[i].has(c))) c++
    rec.colour = c
    for (const i of rec.touch) used[i].add(c)
    ncol = max(ncol, c + 1)
  }
  const sorted = recs.map((r, i) => ({ r, i })).sort((x, y) => x.r.colour - y.r.colour || x.i - y.i)
  const con = new ArrayBuffer(max(1, recs.length) * CON_BYTES)
  const conU = new Uint32Array(con),
    conF = new Float32Array(con)
  const colours = Array.from({ length: ncol }, () => [0, 0])
  sorted.forEach(({ r }, k) => {
    conU.set(r.u, k * 24)
    conF.set(r.f, k * 24 + CON_U)
    const col = colours[r.colour]
    if (!col[1]) col[0] = k
    col[1]++
  })
  // Hydrostats: particle range for the centroid, cavity triangles, margin ring, apex, mass.
  const bodies = hydro.map((h) => {
    const ids = points.flatMap((p, i) => (p.body === h.id ? [i] : []))
    const p0 = Math.min(...ids),
      p1 = Math.max(...ids)
    if (p1 - p0 + 1 !== ids.length) throw Error('Hydrostat points must be contiguous: ' + h.id)
    let mt = 0
    const home = [0, 0, 0]
    for (const i of ids) {
      mt += mass[i]
      for (let k = 0; k < 3; k++) home[k] += pos[i * 4 + k] / ids.length
    }
    const cav = h.cavity.map((t) => t.map(at))
    const triOff = tris.length
    for (const t of cav) tris.push(t)
    const ring = h.margin.map(at)
    const ringOff = tris.length
    // the margin ring as index records (one per vec4u)
    for (const i of ring) tris.push([i, 0, 0])
    const rest = cavityVolume(cav, ring, P)
    const m = ring.map(P).reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length, s[2] + p[2] / ring.length], [0, 0, 0])
    const rm = ring.map(P).reduce((s, p) => s + hypot(p[0] - m[0], p[2] - m[2]) / ring.length, 0)
    return {
      id: h.id,
      p0,
      count: ids.length,
      triOff,
      triCount: cav.length,
      ringOff,
      ringCount: ring.length,
      apex: at(h.apex),
      mass: mt,
      aperture: h.aperture * PI * rm * rm,
      leash: h.leash ?? 0,
      deflect: h.deflect ?? 0,
      refill: h.refill,
      home,
      rest,
    }
  })
  // Skin: resolved against a field program later (soft-runner.js); here only the point indices.
  // bell: a, the apex; b, c, d three margin points a quarter turn apart (the field's bell kind fits a surface of
  // revolution to them); sweep: a, b, c the start, control and end of a quadratic tube, each end pulled toward the
  // control by ends[0] and ends[1] (0.5: a quadratic B-spline piece; the pieces of one chain join smoothly).
  const skin = (desc.skin ?? []).map((s) =>
    s.kind === 'taper'
      ? { shape: s.shape, kind: SKIN.taper, a: at(s.a), b: at(s.b), r: s.r ?? [0.1, 0.1] }
      : s.kind === 'membrane'
        ? { shape: s.shape, kind: SKIN.membrane, a: at(s.a), b: at(s.b), c: at(s.c), r: s.r ?? [0.05] }
        : s.kind === 'bell'
          ? { shape: s.shape, kind: SKIN.bell, a: at(s.a), b: at(s.b), c: at(s.c), d: at(s.d) }
          : s.kind === 'sweep'
            ? { shape: s.shape, kind: SKIN.sweep, a: at(s.a), b: at(s.b), c: at(s.c), r: s.ends ?? [0, 0] }
            : { shape: s.shape, kind: SKIN.point, a: at(s.point) },
  )
  const rest = new Float32Array(muscles.length)
  muscles.forEach((m, i) => (rest[i] = m.rest))
  return {
    n,
    ids: points.map((p) => p.id),
    index,
    pos,
    ptmpl,
    mass,
    con,
    conU,
    conF,
    count: recs.length,
    colours,
    muscles,
    clusters,
    members,
    tris,
    bodies,
    anchors,
    skin,
    medium,
    substeps: desc.substeps ?? 4,
    activation: desc.activation ?? [0.06, 0.14],
    tissues,
  }
}

/** Parent frame (rows x, y, z) of a bone a -> b with a side point d. */
export function parentFrame(a, b, d) {
  const y = norm(sub(b, a))
  let x = sub(d, a)
  x = norm(sub(x, y.map((v) => v * dot(x, y))))
  const z = cross(x, y)
  return [x, y, z]
}

/** Twist of the child's side point e about the child bone b -> c, measured from the parent's side d. */
export function twistAngle(a, b, c, d, e) {
  const u = norm(sub(c, b))
  const F = parentFrame(a, b, d)
  const ref = norm(sub(F[0], u.map((v) => v * dot(F[0], u))))
  const s = sub(e, b)
  const side = norm(sub(s, u.map((v) => v * dot(s, u))))
  return atan2(dot(cross(ref, side), u), dot(ref, side))
}

/**
 * A read-only view of a solved soft body for inspection (an anatomy debug panel, tests): the model plus a state
 * { P, M, B } as SoftXpbd holds it or SoftSolverGPU.read() returns it (k: the instance). Stable fields:
 *   muscles: [{ id, kind:'muscle', a, b (points, m), activation 0..1, force N, length m, rest m,
 *               direction (unit, the pull on b: towards a), drive:'host'|'pulse' }]
 *   sockets: [{ id, kind:'socket', joint:'ball'|'hinge'|'saddle', bones:[a, b, c] ids, centre m,
 *               flex rad, out rad (off the hinge plane), twist rad | null, limits:{ cone | range, range2, twist } }]
 *   bodies:  [{ id, kind:'hydrostat', centroid, axis (unit, thrust), volume m^3, rest m^3 }]
 */
export function inspectSoft(model, { P, M, B }, k = 0) {
  const W = CON_U + CON_F
  const at = (i) => {
    const o = (k * model.n + i) * 4
    return [P[o], P[o + 1], P[o + 2]]
  }
  const nm = model.muscles.length
  const muscles = [],
    sockets = []
  for (let c = 0; c < model.count; c++) {
    const u = model.conU.subarray(c * W, c * W + CON_U),
      f = model.conF.subarray(c * W + CON_U, (c + 1) * W)
    if (u[0] === SOFT.MUSCLE) {
      const j = u[6],
        m = model.muscles[j],
        s = M.subarray((k * nm + j) * 4, (k * nm + j) * 4 + 4)
      const a = at(u[1]),
        b = at(u[2])
      const d = sub(a, b)
      const length = hypot(d[0], d[1], d[2])
      muscles.push({ id: m.name, kind: 'muscle', a, b, activation: s[0], force: s[2], length, rest: m.rest, direction: norm(d), drive: m.mode ? 'pulse' : 'host' })
    } else if (u[0] === SOFT.SOCKET) {
      const [a, b, cc, d] = [u[1], u[2], u[3], u[4]].map(at)
      const F = parentFrame(a, b, d)
      const w = (l) => [0, 1, 2].map((i) => l[0] * F[0][i] + l[1] * F[1][i] + l[2] * F[2][i])
      const Jx = w([f[0], f[1], f[2]]),
        Jy = w([f[3], f[4], f[5]]),
        Jz = cross(Jx, Jy)
      const s = norm(sub(cc, b))
      const kind = ['ball', 'hinge', 'saddle'][u[6]]
      const limits = kind === 'ball' ? { cone: f[6] } : kind === 'hinge' ? { range: [f[6], f[7]] } : { range: [f[6], f[7]], range2: [f[8], f[9]] }
      if (u[5] !== NONE) limits.twist = [f[11], f[12]]
      sockets.push({
        id: model.ids[u[3]],
        kind: 'socket',
        joint: kind,
        bones: [u[1], u[2], u[3]].map((i) => model.ids[i]),
        centre: b,
        flex: atan2(dot(s, Jz), dot(s, Jy)),
        out: Math.asin(max(-1, min(1, dot(s, Jx)))),
        twist: u[5] !== NONE ? twistAngle(a, b, cc, d, at(u[5])) - f[13] : null,
        limits,
      })
    }
  }
  const nb = model.bodies.length
  const bodies = model.bodies.map((b, j) => {
    const o = (k * nb + j) * 12
    return { id: model.ids[b.apex], kind: 'hydrostat', centroid: [B[o + 4], B[o + 5], B[o + 6]], axis: [B[o], B[o + 1], B[o + 2]], volume: B[o + 7], rest: b.rest }
  })
  return { muscles, sockets, bodies }
}

/** Signed volume of a closed triangle list (outward normals give a positive volume). */
export function signedVolume(list, P) {
  let v = 0
  for (const [i, j, k] of list) {
    const a = P(i),
      b = P(j),
      c = P(k)
    v += dot(a, cross(b, c)) / 6
  }
  return v
}

/** Volume under a hydrostat's bell: its cavity triangles closed by a fan over the margin ring. */
export function cavityVolume(cav, ring, P) {
  const m = [0, 0, 0]
  for (const i of ring) {
    const p = P(i)
    for (let k = 0; k < 3; k++) m[k] += p[k] / ring.length
  }
  let v = 0
  for (const [i, j, k] of cav) v += dot(P(i), cross(P(j), P(k))) / 6
  for (let s = 0; s < ring.length; s++) {
    const a = P(ring[s]),
      b = P(ring[(s + 1) % ring.length])
    v += dot(m, cross(a, b)) / 6
  }
  return v
}

// Hill-type muscle (the same curves as lucidleangoose/src/engine/characters/anatomy.js; WGSL copy in
// xpbd-gpu.js). Normalised fibre length l, velocity v in vmax * optimal lengths per second.
export const forceLength = (l) => Math.exp(-(((l - 1) / 0.45) ** 2))
export const forceVelocity = (v) => (v <= 0 ? max(0, (1 + v) / (1 - v / 0.25)) : 1.8 - 0.8 / (1 + v / 0.18))
export const forcePassive = (l) => (l > 1 ? 3 * (l - 1) ** 2 : 0)
export const hill = (a, l, v) => a * forceLength(l) * forceVelocity(v) + forcePassive(l)

/** Activation of a pulse-driven muscle at time t (0..1): a raised sine over the duty part of each cycle. */
export function pulseAt(t, hz, duty, phase) {
  const x = (((t * hz + phase) % 1) + 1) % 1
  return x < duty ? sin((PI * x) / duty) ** 2 : 0
}

export const _vec = { sub, dot, cross, norm, min }
