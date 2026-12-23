// The shared tetrapod: one parametric definition of a four-limbed animal (spine and trunk, two girdles, four limbs
// of three segments with digits, a neck and head, a tail) from which a species' anatomy, its SDF skin and its
// behaviour timing are built. A species is a table of proportions (metres, kilograms, radians); see
// src/worlds/loris-body.js (the slow loris, the first species built from it). The body it builds is the input of
// the muscle-driven simulation (anatomy.js createAnatomy): the same bones, Hill muscles, tendons and fat as Crumble,
// whose channels and signals (crumble-c-body.js) are this file's tetrapodChannels and tetrapodSignals.
// No DOM, no three.js. Docs: docs/slow-loris-20261215.md; skill: skills/tetrapods/SKILL.md.
import { MATERIALS, eulerFromAxes } from './anatomy.js'
// whole-body control (balance, grips, reaching by muscles; no keyed limb motion) for any species built here
export { withAbduction, createWholeBody, limbIK, weightShares, supportMargin } from './whole-body.js'

const { PI, hypot, cos, sin, sqrt, max, min } = Math
const G = 9.81
const LIMBS = [
  ['hindL', 1, false],
  ['foreL', 1, true],
  ['hindR', -1, false],
  ['foreR', -1, true],
]
/** The limb order of every tetrapod body: hind left, fore left, hind right, fore right (anatomy.js CPG order). */
export const LIMB_NAMES = Object.freeze(LIMBS.map(([n]) => n))
const sides = [
  [1, 'L'],
  [-1, 'R'],
]
const cyl = (r, l) => MATERIALS.muscle.density * PI * r * r * l
const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

/** Vertical drop (m) of a limb chain at its rest angles: segment k points along (0, -cos phi, sin phi). */
export function limbDrop(segments) {
  let phi = 0,
    y = 0,
    z = 0
  for (const s of segments) {
    phi += s.rest
    y += cos(phi) * s.length
    z += sin(phi) * s.length
  }
  return { y, z }
}

/**
 * The girdles from the trunk's proportions: limb roots, the hind girdle's height chosen so that the trunk stands
 * level on its rest limbs, and the trunk's rest height above the support. Returns { foreAt(side), hindAt(side),
 * height }.
 */
export function girdles(spec) {
  const t = spec.trunk
  const fore = limbDrop(spec.fore.segments),
    hind = limbDrop(spec.hind.segments)
  const foreY = t.girdleY ?? 0
  const hindY = foreY + (hind.y - fore.y) + (spec.hind.radius - spec.fore.radius)
  const height = fore.y - foreY + spec.fore.radius
  return {
    foreAt: (side) => [side * t.shoulderWidth * 0.5, foreY, t.length * 0.5],
    hindAt: (side) => [side * t.hipWidth * 0.5, hindY, -t.length * 0.5],
    height,
  }
}

/**
 * The control and time constants tuned on Crumble (crumble-c-body.js: tests/tetrapod.test.js checks these against
 * his body), at his mean limb length (m). A species of another size takes them by dynamic (Froude) similarity:
 * times scale with the square root of length, rates with its inverse, stiffnesses per unit inertia (1/s^2) with
 * the inverse of length; dimensionless gains (tone, reflex) stay.
 */
export const REFERENCE = Object.freeze({
  limb: 13.8,
  activation: 0.06,
  deactivation: 0.14,
  vmax: 3,
  posture: 6,
  rollPosture: 40,
  angularDamping: 4,
  damping: 1.4,
  jointDamping: 7,
  limits: Object.freeze({ k: 900, c: 60 }),
  substeps: 1 / 720,
  coupling: 2.5,
  sink: 0.6,
  tone: 0.06,
  reflex: 14,
  reflexRate: 1.2,
})

/** Mean length of the fore and hind limb chains (m). */
export const limbLength = (spec) => (spec.fore.segments.reduce((s, x) => s + x.length, 0) + spec.hind.segments.reduce((s, x) => s + x.length, 0)) / 2

/** REFERENCE scaled to a species by dynamic similarity (lambda = its limb length over Crumble's). */
export function similar(spec) {
  const R = REFERENCE
  const l = limbLength(spec) / R.limb
  const time = Math.sqrt(l),
    rate = 1 / time,
    stiff = 1 / l
  return {
    lambda: l,
    activation: R.activation * time,
    deactivation: R.deactivation * time,
    vmax: R.vmax * rate,
    posture: R.posture * stiff,
    rollPosture: R.rollPosture * stiff,
    angularDamping: R.angularDamping * rate,
    damping: R.damping * rate,
    jointDamping: R.jointDamping * rate,
    limits: { k: R.limits.k * stiff, c: R.limits.c * rate },
    substeps: R.substeps * time,
    coupling: R.coupling * rate,
    sink: R.sink * l,
    tone: R.tone,
    reflex: R.reflex,
    reflexRate: R.reflexRate,
  }
}

// A muscle record (anatomy.js): joint, sign (+1 when shortening raises the joint angle), moment arm r (m), peak
// force fmax (N), optimal fibre length (m), tendon slack, vmax; origin and insertion on bones; belly radius and the
// side its belly bulges to. shape: drawn in the soft layer (belly on tendons).
function muscle(name, joint, sign, r, fmax, fibre, origin, insertion, radius, outward, vmax = 3) {
  return { name, joint, sign, r, fmax, fibre, optimal: fibre, slack: 0.25 * fibre, vmax, origin, insertion, radius, outward, shape: !!origin }
}
const T = (p) => ({ frame: 'trunk', p })
const S = (frame, seg, t, off) => ({ frame, seg, t, off })
// The muscle names of a fore and a hind limb, per joint: [flexor (sign +1), extensor (sign -1)]. The anatomy
// panel names them (anatomy-view.js MUSCLES).
const FORE_MUSCLES = [
  ['delt', 'lat'],
  ['bic', 'tri'],
  ['ffl', 'fex'],
]
const HIND_MUSCLES = [
  ['hfl', 'glu'],
  ['vas', 'ham'],
  ['tib', 'calf'],
]

/**
 * The muscles of one limb, placed from its skeleton: for each joint a flexor on the front of the chain (sign +1)
 * and an extensor behind it (sign -1). The first joint's muscles start on the trunk (above and in front of or
 * behind the root); the others start on the segment above the joint. Forces in body weights (spec.muscle).
 */
export function limbMuscles(spec, limb, side, root, W, vmax = 3) {
  const fore = limb.startsWith('fore')
  const L = fore ? spec.fore : spec.hind
  const names = fore ? FORE_MUSCLES : HIND_MUSCLES
  const s = side > 0 ? 'L' : 'R'
  // per joint: shoulder or hip, elbow or knee, wrist or ankle; spec.muscle.fore / .hind (optional) set a limb pair's own
  const force = ((fore ? spec.muscle.fore : spec.muscle.hind) ?? spec.muscle.force).map((f) => f * W)
  const out = []
  L.segments.forEach((seg, k) => {
    const rs = seg.radius[0]
    const above = k === 0 ? null : L.segments[k - 1]
    for (const sign of [1, -1]) {
      const name = names[k][sign > 0 ? 0 : 1] + s
      // the line of action: on the side it pulls toward (front for a flexor), a moment arm of most of the radius
      const arm = (k === 2 ? 0.55 : 0.8) * rs
      const span = k === 0 ? seg.length * 0.55 : 0.6 * (above.length + seg.length) * 0.5
      const origin =
        k === 0
          ? T(sum(root, [-side * 0.25 * rs, 0.35 * seg.length, sign * 0.45 * seg.length * (fore ? 1 : 0.8)]))
          : S(limb, k - 1, 0.15, [0, 0, sign * 0.8 * above.radius[0]])
      const insertion = S(limb, k, k === 0 ? 0.4 : 0.15, [0, 0, sign * 0.6 * rs])
      const radius = (k === 2 ? 0.45 : 0.6) * (k === 0 ? rs : above.radius[0])
      out.push(muscle(name, limb + k, sign, arm, (sign > 0 ? 1 : 1.2) * force[k], span, origin, insertion, radius, [0.3 * side, 0, sign], vmax))
    }
  })
  return out
}

/** The neck's muscles: two dorsal (drawn), a deep flexor and two rotators (not drawn). */
export function neckMuscles(spec, base, W, vmax = 3) {
  const h = spec.head
  const f = spec.muscle.neck * W
  const r = h.radius
  const m = (...a) => muscle(...a, vmax)
  return [
    m('nekL', 'neck', 1, 0.6 * r, f, 2.4 * r, T(sum(base, [0.5 * r, 0.6 * r, -1.4 * r])), { frame: 'head', p: [0.45 * r, 0.35 * r, -0.6 * r] }, 0.38 * r, [0.6, 1, -0.2]),
    m('nekR', 'neck', 1, 0.6 * r, f, 2.4 * r, T(sum(base, [-0.5 * r, 0.6 * r, -1.4 * r])), { frame: 'head', p: [-0.45 * r, 0.35 * r, -0.6 * r] }, 0.38 * r, [-0.6, 1, -0.2]),
    m('nflex', 'neck', -1, 0.5 * r, 2 * f, 2 * r, null, null, 0.3 * r, null),
    m('yawL', 'yaw', 1, 0.45 * r, 0.4 * f, 1.6 * r, null, null, 0.25 * r, null),
    m('yawR', 'yaw', -1, 0.45 * r, 0.4 * f, 1.6 * r, null, null, 0.25 * r, null),
  ]
}

/**
 * A species' anatomy body (the input of anatomy.js createAnatomy, the scene's physics.anatomy) from its
 * proportions. options.substrate: 'ground' (limbs set apart by the girdles' width) or 'branch' (the hands and
 * feet brought in under the midline, a narrow support); options.individual: per-animal factors from
 * individual(seed) (stride, duty, speed).
 */
export function tetrapodBody(spec, { substrate = 'ground', individual: ind = null } = {}) {
  const M = spec.mass,
    W = M * G
  const g = girdles(spec)
  // control and time constants: Crumble's by similarity, then the species' own (spec.control, spec.trunk)
  const C = { ...similar(spec), ...(spec.control ?? {}) }
  const t = spec.trunk
  const stride = spec.gait.stride * (ind?.stride ?? 1),
    duty = min(0.9, spec.gait.duty + (ind?.duty ?? 0))
  const limbs = LIMBS.map(([name, side, fore]) => {
    const L = fore ? spec.fore : spec.hind
    const root = fore ? g.foreAt(side) : g.hindAt(side)
    // splay: lateral metres per metre of the first two segments. On a branch every hand and foot comes in to
    // grip (x = side * L.grip, about the branch's half width); on the ground the species' own splay.
    const reach = L.segments[0].length + L.segments[1].length
    const drop = limbDrop(L.segments)
    // the foot's distance from the root at rest: the radius it sweeps on as the first joint turns
    const chain = hypot(drop.y, drop.z)
    const splay = substrate === 'branch' ? (side * (L.grip ?? 0) - root[0]) / reach : side * (L.splay ?? 0)
    const offset = spec.gait.offsets[name]
    return {
      name,
      side,
      fore,
      offset,
      phase: (offset + (ind?.phase ?? 0)) % 1,
      attach: root,
      radius: L.radius,
      segments: L.segments.map((s, k) => ({
        joint: 'hinge',
        length: s.length,
        rest: s.rest,
        lo: s.lo,
        hi: s.hi,
        // the first joint sweeps the foot back through the stance distance (stride x duty), so the foot does not
        // slide on the treadmill: half that over the foot's distance from the root, either side of rest (the walk
        // matches the ground only at full amplitude: speeds at or above gait.walk)
        sweep: k === 0 ? +(((stride * duty) / (2 * chain)) * (s.sweep ?? 1)).toFixed(4) : s.sweep,
        lift: s.lift,
        ...(s.extend ? { extend: s.extend } : {}),
        ...(fore && s.raise != null ? { raise: s.raise } : {}),
        ...(s.push ? { push: s.push } : {}),
        mass: cyl(s.radius[0] * 0.8, s.length),
        ...(k < 2 ? { splay: +splay.toFixed(4) } : {}),
      })),
    }
  })
  const base = [0, t.neckY, t.length * 0.5 + t.neckForward]
  const head = spec.head
  const headMass = MATERIALS.muscle.density * (4 / 3) * PI * head.radius ** 3
  const muscles = [
    ...sides.flatMap(([side]) => [...limbMuscles(spec, 'fore' + (side > 0 ? 'L' : 'R'), side, g.foreAt(side), W, C.vmax), ...limbMuscles(spec, 'hind' + (side > 0 ? 'L' : 'R'), side, g.hindAt(side), W, C.vmax)]),
    ...neckMuscles(spec, base, W, C.vmax),
  ]
  const k = W / (spec.contact.sink ?? C.sink)
  const c = 2 * spec.contact.zeta * sqrt(k * (M / 4))
  const r = t.radius
  return {
    species: spec.id,
    trunk: {
      mass: M,
      height: g.height,
      inertia: [M * (t.length ** 2 / 12 + r ** 2 / 4), (M * r * r) / 2],
      damping: t.damping ?? C.damping,
      angularDamping: t.angularDamping ?? C.angularDamping,
      posture: t.posture ?? C.posture,
      rollPosture: t.rollPosture ?? C.rollPosture,
      rear: t.rear ?? 0.35,
    },
    head: { base, length: head.neck, mass: headMass, radius: head.radius, pitch: head.pitch, yaw: head.yaw },
    limbs,
    muscles,
    fat: spec.fat ?? [],
    gait: {
      stride,
      duty,
      coupling: spec.gait.coupling ?? C.coupling,
      ...(spec.gait.land ? { land: spec.gait.land } : {}),
      walk: spec.gait.walk,
      offsets: spec.gait.offsets,
    },
    // on a branch the hands and feet grip (anatomy.js contact.grip): up to grip x W each, within gripReach
    contact: { k, c, kt: k, ct: c, mu: spec.contact.mu, ...(substrate === 'branch' && spec.contact.grip ? { grip: spec.contact.grip * W, gripReach: spec.contact.gripReach } : {}) },
    limits: C.limits,
    jointDamping: C.jointDamping,
    tone: C.tone,
    reflex: C.reflex,
    reflexRate: C.reflexRate,
    activation: C.activation,
    deactivation: C.deactivation,
    armature: C.armature ?? 0,
    substeps: spec.substeps ?? C.substeps,
    softSubsteps: spec.softSubsteps ?? 4,
    // the soft tissue's spring frequencies: faster in a small animal by the same similarity
    tissueRate: +(1 / Math.sqrt(C.lambda)).toFixed(4),
  }
}

/** Seeded per-animal factors (0..1 uniform from a small LCG): no two animals share a timing. */
export function individual(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  return {
    seed,
    rnd,
    stride: 0.88 + 0.24 * rnd(),
    duty: -0.02 + 0.05 * rnd(),
    speed: 0.8 + 0.4 * rnd(),
    phase: rnd(),
    hand: rnd() < 0.5 ? 'L' : 'R',
    tempo: 0.8 + 0.4 * rnd(),
  }
}

/**
 * True when at least `n` limbs are on the support at every sampled moment of a stride, from the CPG offsets and the
 * duty factor alone (the gait's plan; the simulation's contacts are measured in the tests).
 */
export function supportAtLeast(gait, n = 3, samples = 400) {
  const offs = Object.values(gait.offsets ?? {})
  for (let i = 0; i < samples; i++) {
    const p = i / samples
    let down = 0
    for (const o of offs) if ((((p + o) % 1) + 1) % 1 < gait.duty) down++
    if (down < n) return false
  }
  return true
}

// ---- The skin: shape lists (kinds as Crumble's, plus digits) ------------------------------------------------
// kinds: 'muscle' (a capsule on a belly), 'fat' (an ellipsoid on a fat particle), 'trunk' / 'head' (fixed in that
// frame: an ellipsoid at p with radii, or a taper from a to b with radii r), 'bone' (a taper along a limb segment),
// 'end' (an ellipsoid fixed on a limb segment), 'digit' (a taper from the end of a limb's last segment, curled by
// the limb's grip).

/** The limb shapes of a tetrapod: two bone tapers, the hand or foot, its digits (near level only). */
export function limbSkin(spec, limb, s, fore) {
  const L = fore ? spec.fore : spec.hind
  const last = L.segments.length - 1
  // Segment radii also determine inertia and muscle arms. Keep species-specific
  // coat taper and markings independent of those mechanical parameters.
  const out = L.segments.slice(0, last).map((seg, k) => ({
    id: (fore ? ['arm', 'fore'] : ['thigh', 'shin'])[k] + s, kind: 'bone', limb, seg: k,
    r: seg.coatRadius ?? seg.radius, paint: seg.paint ?? L.paint ?? 'coat',
  }))
  const pad = L.pad
  out.push({ id: (fore ? 'hand' : 'foot') + s, kind: 'end', limb, seg: last, t: pad.t, off: pad.off, radii: pad.radii, paint: pad.paint ?? 'coat' })
  for (const [i, d] of (L.digits ?? []).entries())
    out.push({ id: (fore ? 'f' : 't') + (i + 1) + s, kind: 'digit', limb, seg: last, x: d.x, spread: d.spread, length: d.length, r: d.r, thumb: !!d.thumb, near: true, paint: d.paint ?? 'skin' })
  return out
}

/** Every skin shape of a species: its own trunk, head and face shapes, then four limbs and the tail. */
export function tetrapodShapes(spec) {
  const skin = spec.skin
  // a fat pad takes its radii from the species' fat (the soft layer's particle carries its centre)
  const fat = new Map((spec.fat ?? []).map((f) => [f.name, f]))
  const withFat = (list) => list.map((s) => (s.kind === 'fat' && !s.radii ? { ...s, radii: fat.get(s.id).radii } : s))
  return [
    ...withFat(skin.trunk),
    ...withFat(skin.head),
    ...skin.face,
    ...sides.flatMap(([, s]) => [...limbSkin(spec, 'fore' + s, s, true), ...limbSkin(spec, 'hind' + s, s, false)]),
  ]
}

const v = (name) => ({ var: name })

/**
 * Channels for every shape of a field from the simulation's current state (shared by every tetrapod: Crumble's
 * crumbleChannels is this plus his glow). Suffixes: _c centre, _q rotation (Euler YXZ, degrees), _r radii (a
 * muscle's one radius), _a and _b a part's two ends, _act a muscle's activation (0..1); softReach is 1 while the
 * GPU solves the soft layer. shapes: the scene's physics.channels.shapes.
 */
export function tetrapodChannels(sim, out = {}, shapes) {
  const muscles = (sim._muscles ??= Object.fromEntries(sim.muscles.map((m) => [m.name, m])))
  const fats = (sim._fat ??= Object.fromEntries(sim.fat.map((f) => [f.name, f])))
  const X = sim.trunkDir([1, 0, 0]),
    Y = sim.trunkDir([0, 1, 0])
  const hf = sim.headFrame
  const p = [0, 0, 0]
  for (const s of (sim._shapes ??= shapes)) {
    const id = s.id
    if (s.kind === 'muscle') {
      const m = muscles[id]
      sim.belly(m, p)
      const axis = [m.i[0] - m.o[0], m.i[1] - m.o[1], m.i[2] - m.o[2]]
      const len = hypot(...axis) || 1
      // The belly is a capsule on the line of action: most of the span between the tendons, thickness from
      // the volume (it thickens as it shortens). Its centre is the solved belly point, so the bulge lags.
      const r = 0.95 * m.thick
      const f = Math.max(0, 0.46 * len - r) / len
      out[id + '_c'] = [p[0], p[1], p[2]]
      out[id + '_a'] = [p[0] - f * axis[0], p[1] - f * axis[1], p[2] - f * axis[2]]
      out[id + '_b'] = [p[0] + f * axis[0], p[1] + f * axis[1], p[2] + f * axis[2]]
      out[id + '_r'] = r
      out[id + '_act'] = m.a
    } else if (s.kind === 'fat') {
      const f = fats[id]
      out[id + '_c'] = [f.p[0], f.p[1], f.p[2]]
      out[id + '_q'] = f.at.frame === 'head' ? eulerFromAxes(hf.y, hf.x) : eulerFromAxes(Y, X)
    } else if (s.kind === 'trunk' || s.kind === 'head') {
      const at = s.kind === 'trunk' ? sim.trunkPoint : sim.headPoint
      if (s.a) {
        out[id + '_a'] = at(s.a)
        out[id + '_b'] = at(s.b)
      } else if (id === 'jaw' && s.kind === 'head' && sim.jaw > 0) {
        // an open jaw (sim.jaw, rad: a roar, a bite): the jaw shape turns down about a hinge at its back and top
        // (the temporomandibular joint), in the head frame about its lateral axis
        const a = sim.jaw,
          c = Math.cos(a),
          sn = Math.sin(a)
        const r = s.radii ?? [1, 1, 1]
        const h = [s.p[0], s.p[1] + 0.8 * r[1], s.p[2] - 0.8 * r[2]]
        const dy = s.p[1] - h[1],
          dz = s.p[2] - h[2]
        out[id + '_c'] = at([s.p[0], h[1] + dy * c - dz * sn, h[2] + dy * sn + dz * c])
        const y = [0, 1, 2].map((k) => hf.y[k] * c + hf.z[k] * sn)
        out[id + '_q'] = eulerFromAxes(y, hf.x)
      } else {
        out[id + '_c'] = at(s.p)
        out[id + '_q'] = s.kind === 'trunk' ? eulerFromAxes(Y, X) : eulerFromAxes(hf.y, hf.x)
      }
    } else if (s.kind === 'bone') {
      const limb = sim.limb(s.limb)
      out[id + '_a'] = sim.trunkPoint(limb.points[s.seg])
      out[id + '_b'] = sim.trunkPoint(limb.points[s.seg + 1])
    } else if (s.kind === 'end') {
      const limb = sim.limb(s.limb)
      out[id + '_c'] = sim.segmentPoint(s.limb, s.seg, s.t, s.off)
      if (s.pad && limb.padTravel > 0 && limb.pen > 0) out[id + '_c'][1] += Math.min(limb.pen, limb.padTravel)
      const a = sim.trunkPoint(limb.points[s.seg]),
        b = sim.trunkPoint(limb.points[s.seg + 1])
      out[id + '_q'] = eulerFromAxes([a[0] - b[0], a[1] - b[1], a[2] - b[2]], X)
    } else if (s.kind === 'digit') {
      // a digit from the end of the last segment; it curls toward the palm as the limb grips (in stance)
      const limb = sim.limb(s.limb)
      const curl = 0.35 + 0.95 * (limb.grip ?? 0)
      const L = s.length
      out[id + '_a'] = sim.segmentPoint(s.limb, s.seg, 1, [s.x, 0, 0])
      out[id + '_b'] = s.thumb
        ? sim.segmentPoint(s.limb, s.seg, 1, [s.x + s.spread, -0.35 * L * cos(curl), -L * (0.55 + 0.35 * sin(curl))])
        : sim.segmentPoint(s.limb, s.seg, 1, [s.x + s.spread, -L * cos(curl), -L * sin(curl)])
    }
  }
  // softReach: 1 while the GPU solves the soft layer (each part's bounds then grow by its reach), else 0
  out.softReach = sim.softOn === 'gpu' ? 1 : 0
  return out
}

/** The grip of each limb (0 open .. 1 closed), eased toward closed in stance and open in swing; once a frame. */
export function updateGrip(sim, dt, rate = 6) {
  const k = 1 - Math.exp(-rate * max(0, dt))
  for (const l of sim.limbs) l.grip = (l.grip ?? 1) + ((l.contact ? 1 : 0.1) - (l.grip ?? 1)) * k
}

/**
 * Joint anchors under the names a world's footprint, dust and contact code reads (shared with Crumble).
 * pelvis, chest: trunk-frame points of the two girdles' centres.
 */
export function tetrapodSignals(sim, out = {}, { pelvis, chest }) {
  const P = (limb, k) => sim.trunkPoint(sim.limb(limb).points[k])
  out.pelvis = sim.trunkPoint(pelvis)
  out.chest = sim.trunkPoint(chest)
  out.head = sim.headPoint([0, 0, 0])
  for (const [side, s] of [
    ['left', 'L'],
    ['right', 'R'],
  ]) {
    out[side + 'Hip'] = P('hind' + s, 0)
    out[side + 'Knee'] = P('hind' + s, 1)
    // A rolling sole can put the support away from the last joint.
    const sole = (name) => {
      const limb = sim.limb(name)
      const p = limb.cp ? limb.end.slice() : P(name, 3)
      p[1] = Math.max(0, p[1] - limb.radius)
      return p
    }
    out[side + 'Foot'] = sole('hind' + s)
    out[side + 'Shoulder'] = P('fore' + s, 0)
    out[side + 'Elbow'] = P('fore' + s, 1)
    out[side + 'Wrist'] = P('fore' + s, 2)
    out[side + 'Hand'] = sole('fore' + s)
  }
  return out
}

// ---- The field document ---------------------------------------------------------------------------------------

/** The field primitive of one shape, its pose from the channels. paint: { name: material }; reach: { id: m }. */
export function tetrapodPrim(s, { paint, reach = {}, far = false }) {
  const id = s.id
  const material = typeof paint === 'function' ? paint(s) : paint[s.paint ?? 'coat']
  const grow = { expr: 'mul', args: [reach[id] ?? 0, v('softReach')] }
  if (s.kind === 'bone') {
    const r = far ? s.farR ?? s.r.map((x) => x * 1.35) : s.r
    return { type: 'taper', id, params: { start: v(id + '_a'), end: v(id + '_b'), r1: r[0], r2: r[1] }, material }
  }
  if (s.kind === 'digit' || ((s.kind === 'trunk' || s.kind === 'head') && s.a))
    return { type: 'taper', id, params: { start: v(id + '_a'), end: v(id + '_b'), r1: s.r[0], r2: s.r[1] }, material }
  if (s.kind === 'muscle')
    // a capsule on the line of action (exact distance; the belly thickens from the radius channel)
    return { type: 'taper', id, params: { start: v(id + '_a'), end: v(id + '_b'), r1: v(id + '_r'), r2: v(id + '_r'), reach: grow }, material }
  if (s.sphere) return { type: 'sphere', id, params: { r: s.radii[0] }, material, transform: { translate: v(id + '_c') } }
  const soft = s.kind === 'fat'
  return {
    type: 'ellipsoid',
    id,
    params: soft ? { radii: s.radii, reach: grow } : { radii: s.radii },
    material,
    transform: { translate: v(id + '_c'), rotate: v(id + '_q') },
  }
}

/** Reach of each soft part (a belly from its guide, a fat pad from its home): 1.3 x the largest seen, plus margin. */
export function softReach(sim, drive, seconds = 20, margin = 0.1) {
  const reach = {}
  const p = [0, 0, 0]
  const far = (id, a, b) => (reach[id] = Math.max(reach[id] ?? 0, hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])))
  for (let f = 0; f < 60 * seconds; f++) {
    sim.step(1 / 60, drive(f / 60))
    for (const m of sim.muscles) if (m.shape) far(m.name, sim.belly(m, p), m.guide)
    for (const x of sim.fat) far(x.name, x.p, x.home)
  }
  for (const k in reach) reach[k] = +(1.3 * reach[k] + margin).toFixed(4)
  return reach
}

/**
 * A tetrapod's field document (near or far level): params (the palette, editable), channels (the rest pose),
 * physics (the anatomy, the soft layer, inner parts, the shape list), regions Trunk, Head, Face, Arm L/R, Leg L/R.
 * Muscles and the soft layer stay in the physics section (drawn by the anatomy x-ray), not in the skin, when the
 * species' coat hides them (spec.skin.muscles false).
 */
export function tetrapodField(spec, sim, { far = false, reach = {} } = {}) {
  const shapes = tetrapodShapes(spec)
  const rest = tetrapodChannels(sim, {}, shapes)
  rest.softReach = 0
  const round = (x) => (Array.isArray(x) ? x.map(round) : typeof x === 'number' ? +x.toFixed(5) : x)
  const params = {},
    paint = {}
  for (const [name, p] of Object.entries(spec.palette)) {
    params[name] = { type: 'color3', value: p.color, description: p.label }
    paint[name] = { finish: p.finish, color: v(name), ...(p.emit ? { emit: v(p.emit) } : {}) }
  }
  const byId = new Map(shapes.map((s) => [s.id, s]))
  const keep = (list) => list.map((s) => byId.get(s.id) ?? s).filter((s) => (far ? spec.far.includes(s.id) : true) && !(s.near && far))
  const prim = (s) => tetrapodPrim(s, { paint, reach, far })
  const K = spec.skin.blend
  const defs = {
    Trunk: { type: 'smoothUnion', k: K.trunk, children: keep(spec.skin.trunk).map(prim) },
    Head: { type: 'smoothUnion', k: K.head, children: keep(spec.skin.head).map(prim) },
    Face: { type: 'union', children: keep(spec.skin.face).map(prim) },
  }
  for (const [, s] of sides) {
    defs['Arm' + s] = { type: 'smoothUnion', k: K.limb, children: keep(limbSkin(spec, 'fore' + s, s, true)).map(prim) }
    defs['Leg' + s] = { type: 'smoothUnion', k: K.limb, children: keep(limbSkin(spec, 'hind' + s, s, false)).map(prim) }
  }
  for (const id of Object.keys(defs)) if (!defs[id].children.length) delete defs[id]
  const channels = Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, round(x)]))
  for (const p of Object.values(spec.palette)) if (p.emit) channels[p.emit] = 0
  return JSON.parse(
    JSON.stringify({
      title: far ? spec.name + ' (far)' : spec.name,
      version: '2.0',
      fieldVersion: 1,
      meridianWorld: spec.id,
      description: spec.description,
      camera: spec.camera,
      params,
      channels,
      physics: {
        notes:
          'A tetrapod built from one shared definition (src/engine/characters/tetrapod.js) and this species\' proportions. anatomy: the muscle-driven body (anatomy.js): limb chains of hinges with soft limits, Hill muscles driven by a CPG through an equilibrium-point reflex, a trunk held up by contacts, a head with pitch and yaw. soft: muscle bellies on tendons and fat on soft links (lucid/core/physics/soft-model.js). inner: parts the coat hides (simulated and drawn by the anatomy x-ray, not by the skin). channels.shapes: which part places each primitive.',
        anatomy: JSON.parse(JSON.stringify(sim.body, (k, x) => (typeof x === 'number' ? +x.toPrecision(6) : x))),
        soft: sim.layer,
        inner: spec.skin.muscles ? [] : sim.muscles.filter((m) => m.shape).map((m) => m.name),
        channels: {
          suffixes: { _c: 'centre (m)', _q: 'rotation, Euler YXZ (degrees)', _a: 'end A (m)', _b: 'end B (m)', softReach: 'bounds growth factor for GPU-moved parts' },
          shapes,
        },
      },
      defs,
      root: { type: 'union', children: Object.keys(defs).map((id) => ({ type: 'ref', id })) },
    }),
  )
}

/**
 * A behaviour routine with per-animal timing: behaviours [{ id, weight, seconds:[lo, hi], after? }] chosen by
 * weight; each lasts a random time in its range scaled by the animal's tempo. update(dt) -> the current
 * { id, t (seconds in it), u (0..1 of its length), length }; cue(id) starts one now.
 */
export function createRoutine(behaviours, ind, start = null) {
  const total = behaviours.reduce((s, b) => s + b.weight, 0)
  let current = null
  function begin(id) {
    let b = behaviours.find((x) => x.id === id)
    if (!b) {
      let r = ind.rnd() * total
      b = behaviours.find((x) => (r -= x.weight) < 0) ?? behaviours[0]
      if (current && b.id === current.id && behaviours.length > 1) b = behaviours[(behaviours.indexOf(b) + 1) % behaviours.length]
    }
    const [lo, hi] = b.seconds
    current = { id: b.id, t: 0, u: 0, length: (lo + (hi - lo) * ind.rnd()) * ind.tempo, seed: ind.rnd() }
    return current
  }
  begin(start)
  return {
    get current() {
      return current
    },
    update(dt) {
      current.t += dt
      current.u = min(1, current.t / current.length)
      if (current.t >= current.length) {
        const next = behaviours.find((x) => x.id === current.id)?.after
        begin(next ?? null)
      }
      return current
    },
    cue(id) {
      return begin(id)
    },
  }
}
