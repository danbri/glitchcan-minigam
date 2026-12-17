// Crumble (concept C, 2026-12-15): a heavy knuckle-walking ape, about 12.7 m to the
// top of the back (CRUMBLE_SIZE, 2/3 of the first build's 19 m), with a glowing patch of
// hair between the shoulders. The numbers below are the body as first authored at
// 19 m; `similar` (below) scales them to CRUMBLE_SIZE once, as a geometrically and
// dynamically similar animal under the same gravity (Froude scaling: lengths L, masses
// L^3, forces L^3 so muscles stay the same multiple of body weight, times sqrt(L)). This file
// is the body description for the muscle-driven anatomy (src/engine/characters/
// anatomy.js) and the map from the simulated body to the channels of its field
// (scripts/fields/crumble-c.mjs). Metres, kilograms, newtons; trunk frame: +Y up,
// +Z forward, origin at the trunk's centre of mass. Docs:
// docs/crumble-c-anatomy-20261215.md.
import { createAnatomy, MATERIALS } from '../engine/characters/anatomy.js'
import { tetrapodChannels, tetrapodSignals } from '../engine/characters/tetrapod.js'

const { PI, min } = Math
const cyl = (r, l, rho = MATERIALS.muscle.density) => rho * PI * r * r * l
// Owner, 2026-12-15: "resize Crumble defaults across entire system to be 2/3 its current height".
export const CRUMBLE_SIZE = 2 / 3
const M = 1.35e6 // whole body at the authored 19 m, kg (about 1300 m^3 of flesh at ~1040 kg/m^3)
const W = M * 9.81

function fore(side) {
  const name = side > 0 ? 'foreL' : 'foreR'
  // Measured centre of the rounded knuckles in the hand frame, relative
  // to the wrist. Roll it with the hand through the shared sole solver.
  const hand = 1.8, down = hand - 0.075, forward = 0.36
  return {
    name,
    side,
    fore: true,
    offset: side > 0 ? 0.25 : 0.75,
    phase: side > 0 ? 0.25 : 0.75,
    attach: [side * 5.6, 3.5, 4.4],
    radius: 0.9,
    sole: [{ length: Math.hypot(down, forward), offset: Math.atan2(forward, down) }],
    padTravel: 0.15,
    segments: [
      { joint: 'hinge', length: 7.2, rest: 0.12, lo: -0.9, hi: 1.3, sweep: 0.22, lift: 0.08, raise: 0.75, push: -1, mass: cyl(1.7, 7.2), splay: side * 0.06 },
      { joint: 'hinge', length: 7.0, rest: 0.05, lo: -0.12, hi: 2.2, lift: 0.65, raise: 1.5, push: -1, mass: cyl(1.35, 7.0) },
      { joint: 'hinge', length: hand, rest: -0.25, lo: -1.2, hi: 1.0, lift: -0.25, raise: 0.4, mass: cyl(0.9, hand) },
    ],
  }
}
function hind(side) {
  const name = side > 0 ? 'hindL' : 'hindR'
  return {
    name,
    side,
    fore: false,
    offset: side > 0 ? 0 : 0.5,
    phase: side > 0 ? 0 : 0.5,
    attach: [side * 3.6, -3.9, -5.0],
    radius: 0.8,
    segments: [
      { joint: 'hinge', length: 4.8, rest: 0.45, lo: -0.6, hi: 1.8, sweep: 0.36, lift: 0.25, push: -1, mass: cyl(1.6, 4.8) },
      { joint: 'hinge', length: 4.6, rest: -0.95, lo: -2.4, hi: -0.05, lift: -1.1, push: 1, mass: cyl(1.1, 4.6) },
      { joint: 'hinge', length: 2.2, rest: 1.35, lo: 0.6, hi: 2.0, lift: 0.2, push: -1, mass: cyl(0.8, 2.2) },
    ],
  }
}
// A muscle: the joint it crosses, sign (+1 when shortening raises the joint
// angle), moment arm r (m), peak isometric force fmax (N), optimal fibre length,
// tendon slack length, vmax (optimal lengths per second); origin and insertion
// on bones; belly radius at rest; outward direction of the belly's bulge.
const T = (p) => ({ frame: 'trunk', p })
const S = (frame, seg, t, off) => ({ frame, seg, t, off })
function muscle(name, joint, sign, r, fmax, fibre, origin, insertion, radius, outward, extra = {}) {
  return { name, joint, sign, r, fmax, fibre, optimal: fibre, slack: 0.25 * fibre, vmax: 3, origin, insertion, radius, outward, shape: !!origin, ...extra }
}
function limbMuscles(side) {
  const f = side > 0 ? 'foreL' : 'foreR',
    h = side > 0 ? 'hindL' : 'hindR',
    s = side > 0 ? 'L' : 'R'
  // Peak forces in body weights. A real animal of this size could not carry
  // itself (square-cube law); these values are what this giant needs to walk.
  const big = 8 * W,
    mid = 6 * W,
    small = 4 * W
  return [
    // shoulder: deltoid (flexor), latissimus and teres (extensor)
    muscle('delt' + s, f + '0', 1, 1.2, big, 4.6, T([side * 4.9, 4.8, 5.0]), S(f, 0, 0.42, [0.6, 0, 0.55]), 2.2, [side, 0.25, 0.3]),
    muscle('lat' + s, f + '0', -1, 1.4, big, 6.0, T([side * 3.9, 1.2, -1.2]), S(f, 0, 0.3, [0.1, 0, -0.6]), 1.9, [side, 0.2, -0.4]),
    // elbow: biceps (flexor), triceps (extensor)
    muscle('bic' + s, f + '1', 1, 0.9, mid, 4.4, S(f, 0, 0.12, [0.1, 0, 1.0]), S(f, 1, 0.14, [0, 0, 0.6]), 1.35, [0, 0, 1]),
    muscle('tri' + s, f + '1', -1, 0.9, mid, 4.8, S(f, 0, 0.08, [0.3, 0, -1.1]), S(f, 1, 0, [0, 0.45, -0.75]), 1.55, [0.3, 0, -1]),
    // wrist: forearm flexors and extensors
    muscle('ffl' + s, f + '2', 1, 0.45, small, 4.0, S(f, 1, 0.06, [0, 0, 0.75]), S(f, 2, 0.3, [0, 0, 0.5]), 1.3, [0, 0, 1]),
    muscle('fex' + s, f + '2', -1, 0.45, small, 4.0, S(f, 1, 0.06, [0.4, 0, -0.7]), S(f, 2, 0.3, [0, 0, -0.5]), 1.25, [0.4, 0, -1]),
    // hip: gluteals and hamstring heads (extensor), the flexor in the thigh's front
    muscle('glu' + s, h + '0', -1, 1.5, big, 5.2, T([side * 3.2, -2.2, -7.2]), S(h, 0, 0.5, [0.2, 0, -0.8]), 1.5, [side * 0.6, 0.2, -1]),
    muscle('hfl' + s, h + '0', 1, 1.2, big, 5.0, T([side * 3.7, -3.4, -4.2]), S(h, 0, 0.8, [0.2, 0, 0.8]), 1.3, [side * 0.6, 0, 0.6]),
    // knee: vastus (extensor), hamstring (flexor)
    muscle('vas' + s, h + '1', 1, 1.0, mid, 4.4, S(h, 0, 0.12, [0.35, 0, 0.85]), S(h, 1, 0.05, [0, 0, 0.6]), 1.45, [0.4, 0, 1]),
    muscle('ham' + s, h + '1', -1, 1.0, mid, 4.6, S(h, 0, 0.1, [0.1, 0, -1.0]), S(h, 1, 0.16, [0, 0, -0.6]), 1.3, [0, 0, -1]),
    // ankle: calf (plantar flexor), tibialis (dorsiflexor)
    muscle('calf' + s, h + '2', -1, 0.7, mid, 3.6, S(h, 1, 0.06, [0.1, 0, -0.7]), S(h, 2, 0, [0, 0.7, -0.3]), 1.05, [0.2, 0, -1]),
    muscle('tib' + s, h + '2', 1, 0.5, small, 3.6, S(h, 1, 0.1, [0.15, 0, 0.6]), S(h, 2, 0.3, [0, 0, 0.3]), 0.7, [0.3, 0, 1]),
  ]
}
const neckMuscles = [
  // the neck's dorsal muscles (trapezius-like) carry the head; one deep flexor opposes them
  muscle('nekL', 'neck', 1, 1.1, 0.12 * W, 3.4, T([1.9, 5.4, 3.0]), { frame: 'head', p: [1.3, 0.9, -1.6] }, 1.45, [0.6, 1, -0.2]),
  muscle('nekR', 'neck', 1, 1.1, 0.12 * W, 3.4, T([-1.9, 5.4, 3.0]), { frame: 'head', p: [-1.3, 0.9, -1.6] }, 1.45, [-0.6, 1, -0.2]),
  muscle('nflex', 'neck', -1, 1.0, 0.24 * W, 3.0, null, null, 0.8, null),
  muscle('yawL', 'yaw', 1, 0.8, 0.04 * W, 2.4, null, null, 0.6, null),
  muscle('yawR', 'yaw', -1, 0.8, 0.04 * W, 2.4, null, null, 0.6, null),
]
const fat = [
  { name: 'belly', at: T([0, -2.6, 0.6]), radii: [3.4, 2.0, 4.0] },
  { name: 'flankL', at: T([4.4, -0.6, -1.2]), radii: [1.5, 2.3, 3.2] },
  { name: 'flankR', at: T([-4.4, -0.6, -1.2]), radii: [1.5, 2.3, 3.2] },
  { name: 'saddle', at: T([0, 3.1, -2.2]), radii: [3.1, 1.1, 3.6] },
  { name: 'cheekL', at: { frame: 'head', p: [1.6, -0.4, 0.7] }, radii: [0.85, 0.95, 0.95] },
  { name: 'cheekR', at: { frame: 'head', p: [-1.6, -0.4, 0.7] }, radii: [0.85, 0.95, 0.95] },
  // fat over the triceps, inside the arm's silhouette (it sways when the arm lands)
  { name: 'armfatL', at: S('foreL', 0, 0.55, [0.35, 0, -0.55]), radii: [1.0, 1.7, 0.9] },
  { name: 'armfatR', at: S('foreR', 0, 0.55, [0.35, 0, -0.55]), radii: [1.0, 1.7, 0.9] },
]

const authored = Object.freeze({
  trunk: { mass: M, height: 13.2, inertia: [2.6e7, 1.3e7], damping: 1.4, angularDamping: 4, posture: 6, rollPosture: 40, rear: 0.35 },
  head: { base: [0, 3.9, 6.9], length: 2.9, mass: 6.5e4, radius: 2.6, pitch: { rest: 2.0, lo: 1.4, hi: 2.5 }, yaw: { lo: -0.7, hi: 0.7 } },
  limbs: [hind(1), fore(1), hind(-1), fore(-1)],
  muscles: [...limbMuscles(1), ...limbMuscles(-1), ...neckMuscles],
  fat,
  gait: { stride: 9.5, duty: 0.64, coupling: 2.5, walk: 2.4 },
  contact: { k: W / 0.6, c: 2 * 0.8 * Math.sqrt((W / 0.6) * (M / 4)), kt: W / 0.6, ct: 2 * 0.8 * Math.sqrt((W / 0.6) * (M / 4)), mu: 0.9 },
  limits: { k: 900, c: 60 },
  jointDamping: 7,
  tone: 0.06,
  reflex: 14,
  reflexRate: 1.2,
  activation: 0.06,
  deactivation: 0.14,
  substeps: 1 / 720,
  softSubsteps: 4,
})

/**
 * A body description scaled by L as a similar animal under the same gravity (Froude similarity): lengths and
 * radii x L, masses x L^3, forces x L^3 (each muscle stays the same multiple of body weight; a real muscle's
 * force grows with its cross-section, L^2, so a smaller real animal would be relatively stronger), inertias
 * x L^5, contact stiffness x L^2 and damping x L^2.5, times x sqrt(L) (activation), rates / sqrt(L) (damping,
 * coupling, vmax in optimal lengths a second), speeds x sqrt(L) (the walk), stiffness per inertia / L.
 * Angles, activation levels and reflex gains do not change. The integration step is kept (1/720 s).
 */
export function similar(b, L) {
  const T = Math.sqrt(L)
  const len = (v) => (Array.isArray(v) ? v.map((x) => x * L) : v * L)
  const at = (a) => (a ? { ...a, ...(a.p ? { p: len(a.p) } : {}), ...(a.off ? { off: len(a.off) } : {}) } : a)
  return {
    trunk: {
      ...b.trunk,
      mass: b.trunk.mass * L ** 3,
      height: b.trunk.height * L,
      inertia: b.trunk.inertia.map((x) => x * L ** 5),
      damping: b.trunk.damping / T,
      angularDamping: b.trunk.angularDamping / T,
      posture: b.trunk.posture / L,
      rollPosture: b.trunk.rollPosture / L,
    },
    head: { ...b.head, base: len(b.head.base), length: b.head.length * L, mass: b.head.mass * L ** 3, radius: b.head.radius * L },
    limbs: b.limbs.map((l) => ({
      ...l,
      attach: len(l.attach),
      radius: l.radius * L,
      ...(l.sole ? { sole: l.sole.map((p) => ({ ...p, length: p.length * L, ...(p.prefer != null ? { prefer: p.prefer * L } : {}) })) } : {}),
      ...(l.padTravel != null ? { padTravel: l.padTravel * L } : {}),
      segments: l.segments.map((g) => ({ ...g, length: g.length * L, mass: g.mass * L ** 3 })),
    })),
    muscles: b.muscles.map((m) => ({
      ...m,
      r: m.r * L,
      ...(m.wrapRadius != null ? { wrapRadius: m.wrapRadius * L } : {}),
      fmax: m.fmax * L ** 3,
      fibre: m.fibre * L,
      optimal: m.optimal * L,
      slack: m.slack * L,
      vmax: m.vmax / T,
      origin: at(m.origin),
      insertion: at(m.insertion),
      radius: m.radius * L,
    })),
    fat: b.fat.map((f) => ({ ...f, at: at(f.at), radii: len(f.radii) })),
    gait: { ...b.gait, stride: b.gait.stride * L, walk: b.gait.walk * T, coupling: b.gait.coupling / T },
    contact: { ...b.contact, k: b.contact.k * L ** 2, c: b.contact.c * L ** 2.5, kt: b.contact.kt * L ** 2, ct: b.contact.ct * L ** 2.5 },
    limits: { k: b.limits.k / L, c: b.limits.c / T },
    jointDamping: b.jointDamping / T,
    tone: b.tone,
    reflex: b.reflex,
    reflexRate: b.reflexRate,
    activation: b.activation * T,
    deactivation: b.deactivation * T,
    substeps: b.substeps,
    softSubsteps: b.softSubsteps,
  }
}
function freeze(x) {
  if (x && typeof x === 'object') {
    for (const v of Object.values(x)) freeze(v)
    Object.freeze(x)
  }
  return x
}
export const crumbleBody = freeze(similar(authored, CRUMBLE_SIZE))
/** The body as authored at 19 m (the tetrapod REFERENCE was tuned on it; engine/characters/tetrapod.js). */
export const crumbleAuthored = freeze(similar(authored, 1))

/** Metres to the top of his back. */
export const crumbleCHeight = 19 * CRUMBLE_SIZE
/** His street walk, m/s (3.8 m/s at the first build's 19 m; speeds scale with the square root of size). */
export const crumbleWalk = 3.8 * Math.sqrt(CRUMBLE_SIZE)
/** A length as first authored at 19 m, in metres now (for code that places things by his size). */
export const crumbleM = (x) => (Array.isArray(x) ? x.map((v) => v * CRUMBLE_SIZE) : x * CRUMBLE_SIZE)

/**
 * The stance contact (anatomy.js body.contact.solve: a planted hand or foot holds, the limbs carry his weight);
 * the swing follows a planned path; false: the older penalty springs. Measured with scripts/stance-contact.mjs crumble
 * (docs/ground-contact-20261216.md; skill whole-body, "Stance contact").
 */
export const CRUMBLE_SOLVE = Object.freeze({
  iterations: 3, soft: { k: 5, c: 2 }, trunkDamping: 3, null: 0.3, profile: 1, press: 0,
  swing: true, lead: 0, swingClear: 0.1, swingNull: 0.8,
})

/** A simulated Crumble, settled on four limbs. body and soft: a scene's physics.anatomy and physics.soft. */
export function createCrumbleC({ settle = 3, body = crumbleBody, soft = null, solve = CRUMBLE_SOLVE, groundPose } = {}) {
  if (solve) body = { ...body, contact: { ...body.contact, solve: solve === true ? {} : { ...solve, soft: solve.soft && { ...solve.soft } } } }
  const sim = createAnatomy(body, { soft, groundPose })
  if (settle) sim.settle(settle)
  return sim
}

// ---- From the simulated body to the field's channels ----------------------
// Shape lists shared with the authoring script. Each entry names a channel
// prefix; kinds: 'muscle' (ellipsoid on a belly), 'fat' (ellipsoid on a fat
// particle), 'trunk' / 'head' (ellipsoid fixed in that bone frame), 'bone'
// (a taper along a limb segment), 'end' (an ellipsoid fixed on a limb segment).
const sides = [
  [1, 'L'],
  [-1, 'R'],
]
// Shapes as authored at 19 m; scaled to CRUMBLE_SIZE where exported.
function sized(list) {
  return list.map((x) => ({ ...x, ...(x.p ? { p: crumbleM(x.p) } : {}), ...(x.radii ? { radii: crumbleM(x.radii) } : {}), ...(x.r ? { r: crumbleM(x.r) } : {}), ...(x.off ? { off: crumbleM(x.off) } : {}) }))
}
export const trunkShapes = sized([
  { id: 'ribs', kind: 'trunk', p: [0, 1.4, 2.0], radii: [5.4, 4.8, 5.8] },
  { id: 'loin', kind: 'trunk', p: [0, -1.9, -4.2], radii: [3.8, 3.4, 4.9] },
  { id: 'hump', kind: 'trunk', p: [0, 4.3, 2.6], radii: [4.2, 2.3, 4.2] },
  { id: 'belly', kind: 'fat' },
  { id: 'flankL', kind: 'fat' },
  { id: 'flankR', kind: 'fat' },
  { id: 'saddle', kind: 'fat' },
  ...sides.flatMap(([, s]) => [{ id: 'lat' + s, kind: 'muscle' }]),
])
export const headShapes = sized([
  { id: 'skull', kind: 'head', p: [0, 0.35, -0.4], radii: [2.6, 2.45, 2.65] },
  { id: 'crest', kind: 'head', p: [0, 1.9, -1.0], radii: [0.85, 1.15, 2.2] },
  { id: 'brow', kind: 'head', p: [0, 0.85, 1.55], radii: [1.95, 0.5, 0.75] },
  { id: 'muzzle', kind: 'head', p: [0, -0.75, 1.3], radii: [1.6, 1.25, 1.15] },
  { id: 'jaw', kind: 'head', p: [0, -1.65, 0.6], radii: [1.75, 0.85, 1.55] },
  { id: 'cheekL', kind: 'fat' },
  { id: 'cheekR', kind: 'fat' },
  { id: 'earL', kind: 'head', p: [2.2, 0.3, -0.4], radii: [0.3, 0.55, 0.42] },
  { id: 'earR', kind: 'head', p: [-2.2, 0.3, -0.4], radii: [0.3, 0.55, 0.42] },
  { id: 'nekL', kind: 'muscle' },
  { id: 'nekR', kind: 'muscle' },
])
export const faceShapes = sized([
  { id: 'nose', kind: 'head', p: [0, -0.15, 2.3], radii: [0.75, 0.48, 0.32] },
  { id: 'eyeL', kind: 'head', p: [0.72, 0.4, 2.2], radii: [0.24, 0.21, 0.18] },
  { id: 'eyeR', kind: 'head', p: [-0.72, 0.4, 2.2], radii: [0.24, 0.21, 0.18] },
])
export const limbShapes = (limb, s, fore) => sized(limbShapesAuthored(limb, s, fore))
const limbShapesAuthored = (limb, s, fore) =>
  fore
    ? [
        { id: 'bic' + s, kind: 'muscle' },
        { id: 'delt' + s, kind: 'muscle' },
        { id: 'arm' + s, kind: 'bone', limb, seg: 0, r: [1.6, 1.2] },
        { id: 'tri' + s, kind: 'muscle' },
        { id: 'fore' + s, kind: 'bone', limb, seg: 1, r: [1.3, 0.95] },
        { id: 'armfat' + s, kind: 'fat' },
        { id: 'ffl' + s, kind: 'muscle' },
        { id: 'fex' + s, kind: 'muscle' },
        { id: 'hand' + s, kind: 'end', limb, seg: 2, t: 0.5, off: [0, 0, 0.05], radii: [1.3, 1.25, 1.05] },
        { id: 'kn1' + s, kind: 'end', pad: true, limb, seg: 2, t: 1, off: [0.55, 0, 0.35], radii: [0.42, 0.42, 0.5] },
        { id: 'kn2' + s, kind: 'end', pad: true, limb, seg: 2, t: 1, off: [-0.1, 0, 0.45], radii: [0.44, 0.42, 0.5] },
        { id: 'kn3' + s, kind: 'end', pad: true, limb, seg: 2, t: 1, off: [-0.7, 0, 0.35], radii: [0.4, 0.4, 0.46] },
      ]
    : [
        { id: 'hfl' + s, kind: 'muscle' },
        { id: 'glu' + s, kind: 'muscle' },
        { id: 'thigh' + s, kind: 'bone', limb, seg: 0, r: [1.3, 0.95] },
        { id: 'vas' + s, kind: 'muscle' },
        { id: 'ham' + s, kind: 'muscle' },
        { id: 'shin' + s, kind: 'bone', limb, seg: 1, r: [0.9, 0.65] },
        { id: 'calf' + s, kind: 'muscle' },
        { id: 'tib' + s, kind: 'muscle' },
        { id: 'foot' + s, kind: 'end', limb, seg: 2, t: 0.45, off: [0, 0, -0.35], radii: [1.0, 1.55, 0.6] },
        { id: 'toe' + s, kind: 'end', limb, seg: 2, t: 0.25, off: [0.9, 0, -0.2], radii: [0.4, 0.75, 0.4] },
      ]
export const allShapes = () => [
  ...trunkShapes,
  ...headShapes,
  ...faceShapes,
  ...sides.flatMap(([, s]) => [...limbShapes('fore' + s, s, true), ...limbShapes('hind' + s, s, false)]),
]

/**
 * Channels for every shape of the field from the simulation's current state: the shared tetrapod channels
 * (src/engine/characters/tetrapod.js tetrapodChannels: _c, _q, _r, _a, _b, _act, softReach) and the glow of the
 * patch between the shoulders. shapes: the scene's physics.channels.shapes (allShapes() by default).
 */
export function crumbleChannels(sim, out = {}, shapes = null) {
  tetrapodChannels(sim, out, shapes ?? allShapes())
  out.glow = 0.55 + 0.45 * min(1, sim.level)
  return out
}

/** Joint anchors under the names the world's footprint and dust code reads (crumble.js; shared tetrapodSignals). */
export function crumbleSignals(sim, out = {}) {
  return tetrapodSignals(sim, out, { pelvis: crumbleM([0, -1.2, -5.0]), chest: crumbleM([0, 1.5, 3.0]) })
}
