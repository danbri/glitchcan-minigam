// The one definition of a person: a Lucid field document (SDF first) with parameters per person, at two levels
// of primitives ('near' about 22, 'mid' about 11), and the same document posed by the shared gait (gait.js) and
// drawn three ways:
//   live, near and mid   many people in one field program each (crowdProgram): one slot a person, the slot's
//                        channels written each frame from the pose (personSignals); drawn by the field renderer
//                        as a fleet of one (field-fleet.js), so one draw for all near people and one for mid
//   baked, far and dot   the mid program at a standing pose, each primitive tessellated (tessellatePerson):
//                        tapers as frusta, ellipsoids as low spheres, boxes as boxes; every vertex knows its part
//                        and its colour slot, so the vertex stage (gpu-mesh.js kind 29) poses legs and arms
//                        from the person's gait phase and colours it from the person's palette
// Body kinds (adult, child, heavy, tall) come from the body parameters (gait.js bodyParams: age, height,
// build); outfits are 'casual', 'coat' and 'suit' (a Titan settler's heated suit, helmet and pack); hats, hoods,
// bags and carried boxes are features of a person. Everybody is fictional. Docs: docs/characters-20261215.md,
// section 11.
import { compileField } from '../field-program.js'
import { bodyParams, J, JOINT_COUNT, poseInto } from './gait.js'

/** Parts (regions of the field), in drawing order, with the part code the baked mesh's vertex stage reads. */
export const PART = Object.freeze({ Torso: 0, Head: 0, LegL: 1, LegR: 2, ArmL: 3, ArmR: 4, Skirt: 5, Hat: 6, Hood: 7, Helmet: 8, Visor: 8, Pack: 9, Bag: 10, Strap: 10, Box: 11 })
/** Optional parts and their bit in a person's feature flags. */
export const FEATURE = Object.freeze({ Skirt: 1, Hat: 2, Hood: 4, Helmet: 8, Visor: 8, Pack: 16, Bag: 32, Strap: 32, Box: 64 })
/** Colour slots: the order of a person's palette (personPalette) and of the baked mesh's slot index. */
export const SLOTS = Object.freeze(['skin', 'upper', 'lower', 'hair', 'shoe', 'coat', 'hat', 'glass', 'card'])
export const OUTFITS = Object.freeze(['casual', 'coat', 'suit'])

const VECTORS = ['capAt', 'capTurn', 'pelvis', 'chest', 'neck', 'head', 'lShoulder', 'lElbow', 'lWrist', 'lHand', 'rShoulder', 'rElbow', 'rWrist', 'rHand', 'lHip', 'lKnee', 'lAnkle', 'lHeel', 'lToe', 'rHip', 'rKnee', 'rAnkle', 'rHeel', 'rToe', 'waist', 'hem', 'headTurn', 'bodyTurn', 'packAt', 'bagAt', 'boxAt', 'headR', 'packSize', 'bagSize', 'boxSize']
// radii (girths) of the limbs and trunk: w<Part>, apart from the joints' names
const SCALARS = ['wHip', 'wChest', 'wShoulder', 'wPelvis', 'wNeck', 'wUpper', 'wElbow', 'wWrist', 'wHand', 'wThigh', 'wKnee', 'wAnkle', 'wShoe', 'wWaist', 'wHem', 'wStrap']
/** Every parameter of one person (vectors and scalars); colours are the SLOTS. */
export const PARAMS = Object.freeze([...VECTORS, ...SCALARS, ...SLOTS])

const mat = (color, finish, child) => ({ type: 'material', params: { color, finish }, child })
const taper = (start, end, r1, r2, color, finish = 'rubber') => mat(color, finish, { type: 'taper', params: { start, end, r1, r2 } })
const blob = (radii, color, finish = 'rubber', translate = 0) => mat(color, finish, { type: 'ellipsoid', params: { radii }, ...(translate ? { transform: { translate } } : {}) })
const scaled = (v, k) => ({ expr: 'mul', args: [v, k] })
const smooth = (k, children) => ({ type: 'smoothUnion', k, children })
// head-frame offsets are fractions of the head's radii (headR: x, y, z)
const inHead = (k) => scaled('headR', k)

/**
 * The parts of a person at a level: { name: node } in the person's scope (PARAMS as variables). The near level
 * has elbows, hands, shoes, a neck, the hood's opening and the bag's strap; the mid level one or two primitives
 * a limb. The same parameters drive both.
 */
export function personParts(level = 'near') {
  const near = level === 'near'
  const arm = (s) =>
    near
      ? smooth(0.012, [taper(s + 'Shoulder', s + 'Elbow', 'wUpper', 'wElbow', 'upper'), taper(s + 'Elbow', s + 'Wrist', 'wElbow', 'wWrist', 'upper'), taper(s + 'Wrist', s + 'Hand', 'wHand', scaled('wHand', 0.75), 'skin')])
      : taper(s + 'Shoulder', s + 'Wrist', 'wUpper', 'wWrist', 'upper')
  const leg = (s) =>
    near
      ? smooth(0.012, [taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'lower'), taper(s + 'Knee', s + 'Ankle', 'wKnee', 'wAnkle', 'lower'), taper(s + 'Heel', s + 'Toe', 'wShoe', scaled('wShoe', 0.85), 'shoe')])
      : smooth(0.02, [taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'lower'), taper(s + 'Knee', s + 'Toe', 'wKnee', 'wShoe', 'lower')])
  const parts = {
    Torso: smooth(
      0.045,
      near
        ? [taper('pelvis', 'chest', 'wHip', 'wChest', 'upper'), taper('lShoulder', 'rShoulder', 'wShoulder', 'wShoulder', 'upper'), taper('lHip', 'rHip', 'wPelvis', 'wPelvis', 'lower'), taper('chest', 'neck', 'wNeck', scaled('wNeck', 0.9), 'skin')]
        : [taper('pelvis', 'chest', 'wHip', 'wChest', 'upper'), taper('lShoulder', 'rShoulder', 'wShoulder', 'wShoulder', 'upper')],
    ),
    Head: { type: 'transform', transform: { translate: 'head', rotate: 'headTurn' }, child: smooth(0.012, [blob(inHead([0.9, 1.12, 1]), 'skin'), blob(inHead([0.98, 0.92, 1.02]), 'hair', 'rubber', inHead([0, 0.24, -0.16]))]) },
    ArmL: arm('l'),
    ArmR: arm('r'),
    LegL: leg('l'),
    LegR: leg('r'),
    // a long coat's skirt: from the waist to the hem (the hem a point of the secondary physics when near)
    Skirt: taper('waist', 'hem', 'wWaist', 'wHem', 'coat'),
    Hat: { type: 'transform', transform: { translate: 'capAt', rotate: 'capTurn' }, child: blob(inHead([1.04, 0.58, 1.08]), 'hat', 'rubber', inHead([0, 0.62, -0.04])) },
    // a hood: a shell open at the face (near), a cowl behind the head (mid)
    Hood: {
      type: 'transform',
      transform: { translate: 'capAt', rotate: 'capTurn' },
      child: near
        ? { type: 'smoothSubtract', k: 0.02, children: [blob(inHead([1.22, 1.25, 1.2]), 'coat', 'rubber', inHead([0, 0.08, -0.18])), blob(inHead([0.95, 1.05, 1]), 'coat', 'rubber', inHead([0, 0, 0.62]))] }
        : blob(inHead([1.18, 1.2, 1.05]), 'coat', 'rubber', inHead([0, 0.06, -0.3])),
    },
    Helmet: { type: 'transform', transform: { translate: 'capAt', rotate: 'capTurn' }, child: blob(inHead([1.36, 1.38, 1.38]), 'coat', 'paint', inHead([0, 0.05, 0])) },
    Visor: { type: 'transform', transform: { translate: 'capAt', rotate: 'capTurn' }, child: blob(inHead([1.05, 0.72, 0.9]), 'glass', 'glass', inHead([0, 0.08, 0.55])) },
    Pack: { type: 'transform', transform: { translate: 'packAt', rotate: 'bodyTurn' }, child: mat('coat', 'paint', { type: 'box', params: { size: 'packSize', round: 0.03 } }) },
    Bag: { type: 'transform', transform: { translate: 'bagAt', rotate: 'bodyTurn' }, child: mat('hat', 'rubber', { type: 'box', params: { size: 'bagSize', round: 0.025 } }) },
    Box: { type: 'transform', transform: { translate: 'boxAt', rotate: 'bodyTurn' }, child: mat('card', 'rubber', { type: 'box', params: { size: 'boxSize', round: 0.008 } }) },
  }
  if (near) parts.Strap = taper('rShoulder', 'bagAt', 'wStrap', 'wStrap', 'hat')
  return parts
}

/** The Lucid document of one person at a level, its parameters bound to channels `prefix` + name. */
function personDefs(level) {
  const parts = personParts(level)
  const defs = { ...parts, Person: { type: 'union', children: Object.keys(parts).map((id) => ({ type: 'ref', id })) } }
  return defs
}
const bind = (prefix) => Object.fromEntries(PARAMS.map((n) => [n, prefix + n]))

/**
 * A crowd program: `slots` people of one level in one field program, person k's channels named 'p<k>_' + name.
 * Returns { program, slots: [{ groups: [{ group, part, feature }] }], level, prefix(k) }. Groups of a slot that
 * is not in use, and features a person does not have, are left out of program.visibleGroups by the caller.
 */
export function crowdProgram(level, slots) {
  const defs = personDefs(level)
  const channels = {}
  const stand = standSignals()
  for (let k = 0; k < slots; k++) {
    defs['S' + k] = { type: 'ref', id: 'Person', params: bind('p' + k + '_') }
    for (const n of PARAMS) channels['p' + k + '_' + n] = structuredClone(stand[n])
  }
  const doc = { fieldVersion: 1, title: 'People · ' + level, channels, defs, root: { type: 'union', children: Array.from({ length: slots }, (_, k) => ({ type: 'ref', id: 'S' + k })) } }
  const program = compileField(doc)
  program.name = 'People · ' + level
  const out = Array.from({ length: slots }, () => ({ groups: [] }))
  for (const g of program.groups) {
    // the layer path of a shape: /S<k>/Person/<Part>
    const path = g.shapes[0].layerId.split('/')
    const k = Number(path[1].slice(1)),
      part = path[3]
    out[k].groups.push({ group: g, part, feature: FEATURE[part] ?? 0, shapes: g.shapes.length })
  }
  return { program, slots: out, level, document: doc }
}

/** One person's program at a level, at the standing reference pose (for the bakes and the tests). */
export function personProgram(level = 'mid', signals = standSignals()) {
  const doc = { fieldVersion: 1, title: 'Person · ' + level, channels: { ...signals }, defs: personDefs(level), root: { type: 'ref', id: 'Person', params: Object.fromEntries(PARAMS.map((n) => [n, n])) } }
  return compileField(doc)
}

// ---- parameters of a person ----

/** The outfit, features and palette of person k (hash r(j) in 0..1). titan: the settler's suits, no umbrellas of Earth. */
export function personLook(p, titan = false) {
  const r = (j) => frac(Math.sin((p.k + 1) * 12.9898 + j * 78.233) * 43758.5453)
  const child = p.ident.age < 14
  const outfit = titan ? (r(1) < 0.55 ? 'suit' : r(1) < 0.85 ? 'coat' : 'casual') : r(1) < (p.coat ? 1 : 0) ? 'coat' : 'casual'
  let f = 0
  if (outfit === 'coat') f |= FEATURE.Skirt
  if (outfit === 'suit') f |= FEATURE.Helmet | FEATURE.Pack
  else if (r(2) < (titan ? 0.35 : 0.18)) f |= FEATURE.Hood
  else if (r(3) < 0.25) f |= FEATURE.Hat
  if (p.bag && !child) f |= FEATURE.Bag
  return { outfit, features: f, kind: child ? 'child' : p.body.weight > 0.68 ? 'heavy' : p.body.H > 1.8 ? 'tall' : outfit === 'suit' ? 'settler' : 'adult' }
}
const frac = (x) => x - Math.floor(x)

/** The palette of a person: SLOTS as linear RGB (0..1), from the character's HSL colours and its look. */
export function personPalette(p, look) {
  const c = p.colours
  // clothes of everyday wear: saturation held down (dyes, not paint)
  const rgb = (h) => hslToRgb(h[0], h[1], h[2])
  const cloth = (h) => hslToRgb(h[0], Math.min(h[1], 0.2 + 0.4 * h[1]), h[2])
  const top = cloth(c.top),
    coat = cloth(c.coat)
  const suit = look.outfit === 'suit'
  // suits are worn: muted work colours with a bright stripe of the top's hue on the helmet and pack
  const suitC = suit ? hslToRgb((c.coat[0] + 0.5) % 1, 0.18 + 0.2 * c.coat[1], 0.32 + 0.25 * c.coat[2]) : coat
  return {
    skin: rgb(c.skin),
    upper: suit ? suitC : look.outfit === 'coat' ? coat : top,
    lower: suit ? suitC.map((v) => v * 0.8) : rgb(c.legs),
    hair: rgb(c.hair),
    shoe: suit ? [0.09, 0.085, 0.08] : hslToRgb(0.08, 0.25, 0.08 + 0.15 * c.legs[2]),
    coat: suit ? top : coat,
    hat: hslToRgb((c.top[0] + 0.33) % 1, 0.45, 0.35),
    glass: [0.05, 0.08, 0.1],
    card: [0.55, 0.4, 0.24],
  }
}
export function hslToRgb(h, s, l) {
  const k = (n) => (n + h * 12) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  // sRGB to linear (the field shader works in linear light)
  return [f(0), f(8), f(4)].map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
}

const V = (out, n) => out[n] ?? (out[n] = [0, 0, 0])
const put = (a, x, y, z) => ((a[0] = x), (a[1] = y), (a[2] = z), a)
const set3 = (out, n, w, j) => put(V(out, n), w[j * 3], w[j * 3 + 1], w[j * 3 + 2])

/**
 * Write a person's parameters into out (an object of PARAMS: arrays reused, numbers set): joints of the world pose
 * w (Float32Array of JOINT_COUNT * 3, the system's frame), the body b (gait.js bodyParams), heading (rad), look
 * yaw, the look (personLook), the palette and the secondary points (hem, bag) or null. Used for live slots each
 * frame and for the bakes once.
 */
export function personSignals(out, w, b, { heading = 0, yaw = 0, look, palette, hem = null, bag = null, carry = 0 }) {
  const H = b.H,
    wt = b.weight,
    s = H / 1.7
  const suit = look.outfit === 'suit'
  const bulk = suit ? 1.18 : look.outfit === 'coat' ? 1.08 : 1
  const names = ['pelvis', 'chest', 'neck', 'head', 'lShoulder', 'lElbow', 'lWrist', 'rShoulder', 'rElbow', 'rWrist', 'lHip', 'lKnee', 'lAnkle', 'lToe', 'rHip', 'rKnee', 'rAnkle', 'rToe']
  for (const n of names) set3(out, n, w, J[n])
  // hands: on from the wrist along the forearm
  for (const sd of ['l', 'r']) {
    const e = out[sd + 'Elbow'],
      wr = out[sd + 'Wrist']
    const dx = wr[0] - e[0], dy = wr[1] - e[1], dz = wr[2] - e[2]
    const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    const h = 0.085 * H
    put(V(out, sd + 'Hand'), wr[0] + (dx / L) * h, wr[1] + (dy / L) * h, wr[2] + (dz / L) * h)
    // the heel: under and behind the ankle (the shoe from heel to toe)
    const a = out[sd + 'Ankle'],
      t = out[sd + 'Toe']
    put(V(out, sd + 'Heel'), a[0] - (t[0] - a[0]) * 0.18, a[1] - b.ankle * 0.45, a[2] - (t[2] - a[2]) * 0.18)
    // the toe a little down to the sole
    t[1] = Math.max(t[1] - b.ankle * 0.35, a[1] - b.ankle * 0.6)
  }
  const sh = Math.sin(heading), ch = Math.cos(heading)
  const P = out.pelvis, C = out.chest
  // the parameters of features a person does not have are left as they were (their regions are not drawn), so
  // the program does not pose them again
  const f = look.features
  put(V(out, 'headTurn'), 0, ((heading + yaw) * 180) / Math.PI, 0)
  if (f & (FEATURE.Hat | FEATURE.Hood | FEATURE.Helmet)) {
    put(V(out, 'capAt'), out.head[0], out.head[1], out.head[2])
    put(V(out, 'capTurn'), 0, out.headTurn[1], 0)
  }
  if (f & (FEATURE.Pack | FEATURE.Bag | FEATURE.Box)) put(V(out, 'bodyTurn'), 0, (heading * 180) / Math.PI, 0)
  let seated = false
  if (f & FEATURE.Skirt) {
    // the waist: a little above the pelvis; the hem hangs to the knees unless the secondary physics gives one
    put(V(out, 'waist'), P[0] + (C[0] - P[0]) * 0.25, P[1] + (C[1] - P[1]) * 0.25, P[2] + (C[2] - P[2]) * 0.25)
    const W = out.waist, lk = out.lKnee, rk = out.rKnee
    // seated (the knees near the seat's height): the coat lies on the thighs; standing it hangs to the knees. The
    // secondary physics only swings the hem about that point (at most 0.12 H to the side, no higher or lower)
    seated = P[1] - Math.min(lk[1], rk[1]) < 0.2 * H
    let x, y, z
    if (seated) (x = (lk[0] + rk[0]) / 2), (y = (lk[1] + rk[1]) / 2), (z = (lk[2] + rk[2]) / 2)
    else (x = P[0] - sh * 0.05 * H), (y = Math.max(Math.min(lk[1], rk[1]) + 0.02 * H, P[1] - 0.3 * H)), (z = P[2] - ch * 0.05 * H)
    if (hem && !seated) {
      const sx = hem[0] - x, sz = hem[2] - z
      const sw = Math.sqrt(sx * sx + sz * sz), lim = 0.12 * H
      const q = sw > lim ? lim / sw : 1
      x += sx * q
      z += sz * q
    }
    // never longer than the coat
    const dx = x - W[0], dy = y - W[1], dz = z - W[2]
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz), max = 0.36 * H
    const k = d > max ? max / d : 1
    put(V(out, 'hem'), W[0] + dx * k, W[1] + dy * k, W[2] + dz * k)
  }
  if (f & FEATURE.Pack) {
    const back = 0.11 * H * bulk
    put(V(out, 'packAt'), C[0] - sh * back, C[1] - 0.12 * H, C[2] - ch * back)
    put(V(out, 'packSize'), 0.16 * s, 0.2 * s, 0.075 * s)
  }
  if (f & FEATURE.Bag) {
    const rs = out.rShoulder
    if (bag) put(V(out, 'bagAt'), bag[0], bag[1], bag[2])
    else put(V(out, 'bagAt'), rs[0] - ch * 0.07 * s, rs[1] - 0.4 * s, rs[2] + sh * 0.07 * s)
    put(V(out, 'bagSize'), 0.12 * s, 0.1 * s, 0.045 * s)
  }
  if (f & FEATURE.Box) {
    // a carried box between the hands, in front of the chest
    const lw = out.lWrist, rw = out.rWrist
    put(V(out, 'boxAt'), (lw[0] + rw[0]) / 2 + sh * 0.06 * s, (lw[1] + rw[1]) / 2 + 0.06 * s, (lw[2] + rw[2]) / 2 + ch * 0.06 * s)
    put(V(out, 'boxSize'), 0.17 * s * (carry || 1), 0.13 * s * (carry || 1), 0.15 * s * (carry || 1))
  }
  const hr = b.headR
  put(V(out, 'headR'), hr, hr, hr)
  const g = 0.9 + 0.5 * wt // girth from the build
  out.wHip = 0.074 * H * g * bulk
  out.wChest = 0.08 * H * (0.92 + 0.35 * wt) * bulk
  out.wShoulder = 0.048 * H * (0.9 + 0.3 * wt) * bulk
  out.wPelvis = 0.06 * H * g
  out.wNeck = 0.03 * H
  out.wUpper = 0.03 * H * (0.9 + 0.4 * wt) * bulk
  out.wElbow = 0.025 * H * (0.9 + 0.3 * wt) * bulk
  out.wWrist = 0.02 * H * bulk
  out.wHand = (suit ? 0.026 : 0.022) * H
  out.wThigh = 0.046 * H * g * (suit ? 1.12 : 1)
  out.wKnee = 0.034 * H * (0.9 + 0.3 * wt) * (suit ? 1.12 : 1)
  out.wAnkle = 0.025 * H * (suit ? 1.25 : 1)
  out.wShoe = (suit ? 0.036 : 0.03) * H
  out.wWaist = 0.095 * H * g
  // seated, the coat's hem spans the two thighs, not a standing coat's flare
  out.wHem = (seated ? 0.055 : 0.125) * H * g
  out.wStrap = 0.007 * H
  for (const n of SLOTS) {
    const c = palette[n]
    put(V(out, n), c[0], c[1], c[2])
  }
  return out
}

// ---- the reference person (bakes, defaults) ----

let standCache = null
/** The reference body (1.7 m, middle build) standing, facing +z: the parameters of the bakes and the defaults. */
export function standSignals() {
  if (standCache) return standCache
  const b = bodyParams(7, { age: 35, build: 0.45 })
  b.H = 1.7
  Object.assign(b, { leg: 0.53 * 1.7, thigh: 0.245 * 1.7, shin: 0.246 * 1.7, ankle: 0.039 * 1.7, foot: 0.13 * 1.7, hipW: 0.19 * 1.7 * 0.55, shoulderW: 0.255 * 1.7, torso: 0.29 * 1.7, neck: 0.06 * 1.7, headR: 0.065 * 1.7, upperArm: 0.172 * 1.7, foreArm: 0.157 * 1.7 })
  const w = new Float32Array(JOINT_COUNT * 3)
  poseInto(w, b, { walk: 0, t: 0, speed: 0 })
  const look = { outfit: 'casual', features: 255 }
  // colour slots coded by index: the bake reads the slot back from a primitive's colour
  const palette = Object.fromEntries(SLOTS.map((n, i) => [n, [i / 16, 0, 0]]))
  standCache = personSignals({}, w, b, { look, palette })
  standCache.body = b
  return standCache
}

/** The colour slot (index in SLOTS) a baked primitive was coded with (standSignals' palette). */
export const slotOfColour = (c) => Math.max(0, Math.min(SLOTS.length - 1, Math.round(c.x * 16)))

// ---- the bakes: the mid program's primitives, tessellated ----

/**
 * Tessellate the primitives of a person program (personProgram at the standing pose) into one mesh: tapers as
 * `sides`-sided frusta with flat caps, ellipsoids as spheres of `sides` x `rings`, boxes as boxes. Returns
 * { position, normal, wall (pivot xyz, part), panel (slot, feature, 0, 0), index, triangles }. The pivot of a leg
 * is its hip, of an arm its shoulder (the vertex stage swings the part about it); others their part's centre.
 * keep(part) chooses parts (the dot keeps few).
 */
export function tessellatePerson(program, { sides = 6, rings = 4, keep = () => true } = {}) {
  const pos = [], nor = [], wall = [], panel = [], index = []
  const stand = standSignals()
  const pivotOf = (part) =>
    part === 'LegL' ? stand.lHip : part === 'LegR' ? stand.rHip : part === 'ArmL' ? stand.lShoulder : part === 'ArmR' ? stand.rShoulder : part === 'Skirt' ? stand.waist : stand.pelvis
  for (const g of program.groups) {
    const part = g.shapes[0].layerId.split('/').pop()
    if (!keep(part)) continue
    // the hood's opening (a cut) is not tessellated: its shell is
    const shapes = g.op === 'smoothSubtract' || g.op === 'subtract' ? g.shapes.slice(0, 1) : g.shapes
    const code = PART[part] ?? 0,
      feature = FEATURE[part] ?? 0,
      pv = pivotOf(part)
    for (const s of shapes) {
      const slot = slotOfColour(s.color)
      const base = pos.length / 3
      const vert = (x, y, z, nx, ny, nz) => {
        pos.push(x, y, z)
        const l = Math.hypot(nx, ny, nz) || 1
        nor.push(nx / l, ny / l, nz / l)
        wall.push(pv[0], pv[1], pv[2], code)
        panel.push(slot, feature, 0, 0)
      }
      if (s.type === 'taper') frustum(vert, index, base, s.a, s.b, s.size.x, s.size.z, sides)
      else if (s.type === 'ellipsoid') ellipsoid(vert, index, base, s.center, s.quat, s.size, sides, rings)
      else if (s.type === 'box') box(vert, index, base, s.center, s.quat, s.size)
    }
  }
  // outward winding: a triangle whose face turns against its vertices' normals is flipped
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2]
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx
    const nx = nor[a] + nor[b] + nor[c], ny = nor[a + 1] + nor[b + 1] + nor[c + 1], nz = nor[a + 2] + nor[b + 2] + nor[c + 2]
    if (fx * nx + fy * ny + fz * nz < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  }
  return { position: new Float32Array(pos), normal: new Float32Array(nor), wall: new Float32Array(wall), panel: new Float32Array(panel), index: new Uint32Array(index), triangles: index.length / 3 }
}

function basisOf(ax, ay, az) {
  // two unit vectors across the axis
  let ux = 0, uy = 0, uz = 0
  if (Math.abs(ay) < 0.9) (ux = -az), (uz = ax)
  else (ux = 1), (uy = 0), (uz = 0)
  let l = Math.hypot(ux, uy, uz)
  ux /= l; uy /= l; uz /= l
  const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux
  return [ux, uy, uz, vx, vy, vz]
}
function frustum(vert, index, base, a, b, r1, r2, n) {
  let ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z
  const L = Math.hypot(ax, ay, az) || 1e-6
  ax /= L; ay /= L; az /= L
  const [ux, uy, uz, vx, vy, vz] = basisOf(ax, ay, az)
  // the side, with the caps pushed out by the radii (a capsule's reach), and a centre vertex at each end
  const slope = (r1 - r2) / L
  for (let e = 0; e < 2; e++) {
    const c = e ? b : a, r = e ? r2 : r1, k = e ? r2 : -r1
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI, co = Math.cos(t), si = Math.sin(t)
      const nx = ux * co + vx * si, ny = uy * co + vy * si, nz = uz * co + vz * si
      vert(c.x + nx * r + ax * k * 0.35, c.y + ny * r + ay * k * 0.35, c.z + nz * r + az * k * 0.35, nx + ax * slope, ny + ay * slope, nz + az * slope)
    }
  }
  vert(a.x - ax * r1, a.y - ay * r1, a.z - az * r1, -ax, -ay, -az)
  vert(b.x + ax * r2, b.y + ay * r2, b.z + az * r2, ax, ay, az)
  const ca = base + 2 * n, cb = ca + 1
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    index.push(base + i, base + n + i, base + j, base + j, base + n + i, base + n + j)
    index.push(ca, base + i, base + j, cb, base + n + j, base + n + i)
  }
}
function rotate(q, x, y, z) {
  // v + 2 q.xyz x (q.xyz x v + w v)
  const tx = q.y * z - q.z * y + q.w * x, ty = q.z * x - q.x * z + q.w * y, tz = q.x * y - q.y * x + q.w * z
  return [x + 2 * (q.y * tz - q.z * ty), y + 2 * (q.z * tx - q.x * tz), z + 2 * (q.x * ty - q.y * tx)]
}
function ellipsoid(vert, index, base, c, q, r, n, m) {
  for (let j = 0; j <= m; j++) {
    const phi = (j / m) * Math.PI, sp = Math.sin(phi), cp = Math.cos(phi)
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI
      const ux = sp * Math.cos(t), uy = cp, uz = sp * Math.sin(t)
      const p = rotate(q, ux * r.x, uy * r.y, uz * r.z)
      const nn = rotate(q, ux / r.x, uy / r.y, uz / r.z)
      vert(c.x + p[0], c.y + p[1], c.z + p[2], nn[0], nn[1], nn[2])
    }
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = base + j * n + i, b = base + j * n + ((i + 1) % n), c2 = a + n, d = b + n
      if (j > 0) index.push(a, b, c2)
      if (j < m - 1) index.push(b, d, c2)
    }
}
function box(vert, index, base, c, q, h) {
  const faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  let k = 0
  for (const [fx, fy, fz] of faces) {
    // two axes across the face
    const ax = fx ? [0, 1, 0] : [1, 0, 0], bx = fz ? [0, 1, 0] : [0, 0, 1]
    const u = fy ? [1, 0, 0] : ax, v = fy ? [0, 0, 1] : fx ? [0, 0, 1] : bx
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lx = fx + u[0] * s + v[0] * t, ly = fy + u[1] * s + v[1] * t, lz = fz + u[2] * s + v[2] * t
      const p = rotate(q, lx * h.x, ly * h.y, lz * h.z)
      const nn = rotate(q, fx, fy, fz)
      vert(c.x + p[0], c.y + p[1], c.z + p[2], nn[0], nn[1], nn[2])
    }
    // wind outward
    const o = base + k * 4
    const out = (u[1] * v[2] - u[2] * v[1]) * fx + (u[2] * v[0] - u[0] * v[2]) * fy + (u[0] * v[1] - u[1] * v[0]) * fz > 0
    if (out) index.push(o, o + 1, o + 2, o, o + 2, o + 3)
    else index.push(o, o + 2, o + 1, o, o + 3, o + 2)
    k++
  }
}
