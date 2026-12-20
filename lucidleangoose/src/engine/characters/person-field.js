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
import { HEAD_YAW, HEAD_YAW_WALK } from './biped.js'
import { finishId } from '../materials.js'
import { indoorPalette, kindFinishes, kindOf, kindPalette, kindParts, KINDS, PRESETS, shapeBody } from './outfits.js'

/** The crowd radius of a kind, against the person's own (system.js r). */
const RADIUS_OF = Object.freeze({ casual: 1, coat: 1.05, loper: 1.2, glider: 1, exo: 1.3, android: 1.15 })

const standingHem = b => .125 * (b.girthH ?? b.H) * (.9 + .5 * b.weight)
const handRadius = b => .022 * (b.girthH ?? b.H)

/** Distance from the midline for the centre of a hand passing the standing hem. */
export function coatClearance(b) {
  // The shorter hem reaches its full width as the cuff passes it.
  return standingHem(b) + handRadius(b) + 0.01 * b.H
}

const HAND = .085, HALF_WIDTH = .17, HALF_DEPTH = .15

// Ground footprint of the box over the planned palms, in actor axes.
export function planParcel(out, pose, body, carry) {
  const height = body.girthH ?? body.H
  const scale = height / 1.7 * carry
  let x = 0, z = 0
  for (let side = 0; side < 2; side++) {
    const w = 3 * (side ? J.rWrist : J.lWrist)
    const e = 3 * (side ? J.rElbow : J.lElbow)
    const dx = pose[w] - pose[e], dy = pose[w+1] - pose[e+1], dz = pose[w+2] - pose[e+2]
    const q = .5 * HAND * height / (Math.sqrt(dx*dx + dy*dy + dz*dz) || 1)
    x += .5 * (pose[w] + q*dx)
    z += .5 * (pose[w+2] + q*dz)
  }
  out.x0 = x - HALF_WIDTH * scale
  out.x1 = x + HALF_WIDTH * scale
  out.z0 = z - HALF_DEPTH * scale
  out.z1 = z + HALF_DEPTH * scale
  out.reach = Math.sqrt((Math.abs(x) + HALF_WIDTH * scale)**2 + (Math.abs(z) + HALF_DEPTH * scale)**2)
  return out
}

/** Parts (regions of the field), with the part code the baked mesh's vertex stage reads (1, 2 legs and 3, 4 arms
 * swing about the hips and shoulders; 5 the coat's skirt and the cape). */
export const PART = Object.freeze({
  Torso: 0, Head: 0, LegL: 1, LegR: 2, ArmL: 3, ArmR: 4, Skirt: 5, Hat: 6, Hood: 7, Helmet: 8, Visor: 8, Pack: 9, Bag: 10, Strap: 10, Box: 11,
  Bubble: 8, Collar: 0, Belt: 0, Lamp: 0, Band: 0, ShinL: 1, ShinR: 2, BootL: 1, BootR: 2, Cape: 5, Drone: 0,
  ShellTorso: 0, ShellArmL: 3, ShellArmR: 4, ShellLegL: 1, ShellLegR: 2, ShellHead: 8, Slit: 8, Crest: 8, Keel: 0, Rings: 0, Halo: 8,
  ExoLegL: 1, ExoLegR: 2, ExoFrame: 0, Scarf: 0, Beard: 8,
})
/** A person's feature flags: each part is drawn only when its bit is set (person-field's regions, the bakes'
 * vertices). Legs, Body and Head are the person's own; robots and a rider leave some out. */
export const FEATURE = Object.freeze({
  Skirt: 1, Hat: 2, Hood: 4, Helmet: 8, Visor: 8, Pack: 16, Bag: 32, Strap: 32, Box: 64,
  LegL: 128, LegR: 128, Torso: 256, ArmL: 256, ArmR: 256, Head: 512,
  Bubble: 1024, Collar: 1024, Belt: 1024, Lamp: 1024, Band: 1024, ShinL: 1024, ShinR: 1024, BootL: 1024, BootR: 1024,
  Cape: 2048, Drone: 4096,
  ShellTorso: 8192, ShellArmL: 8192, ShellArmR: 8192, ShellLegL: 8192, ShellLegR: 8192, ShellHead: 8192, Slit: 8192, Crest: 8192, Keel: 8192, Rings: 8192,
  Halo: 16384, ExoLegL: 32768, ExoLegR: 32768, ExoFrame: 32768, Scarf: 65536, Beard: 131072,
})
/** The feature names of outfits.js (a kind's parts) to their bits. */
const BITS = { Legs: 128, Body: 256, Head: 512, Suit: 1024, Cape: 2048, Drone: 4096, Shell: 8192, Halo: 16384, Exo: 32768, Scarf: 65536, Beard: 131072, Skirt: 1, Hat: 2, Hood: 4, Helmet: 8, Pack: 16, Bag: 32, Box: 64 }
/** Every feature bit. */
export const ALL_FEATURES = 0x3ffff
/** Colour slots: the order of a person's palette (personPalette) and of the baked mesh's slot index. */
export const SLOTS = Object.freeze(['skin', 'upper', 'lower', 'hair', 'shoe', 'coat', 'hat', 'glass', 'card', 'light', 'band'])
export const OUTFITS = KINDS

const VECTORS = ['capAt', 'capTurn', 'pelvis', 'chest', 'neck', 'head', 'lShoulder', 'lElbow', 'lWrist', 'lHand', 'rShoulder', 'rElbow', 'rWrist', 'rHand', 'lHip', 'lKnee', 'lAnkle', 'lHeel', 'lToe', 'rHip', 'rKnee', 'rAnkle', 'rHeel', 'rToe', 'waist', 'hem', 'headTurn', 'bodyTurn', 'packAt', 'bagAt', 'boxAt', 'headR', 'packSize', 'bagSize', 'boxSize',
  'collarAt', 'beltAt', 'lampAt', 'bandAt', 'lShin', 'rShin', 'lShinTurn', 'rShinTurn', 'droneAt', 'capeAt', 'capeTurn', 'capeSize',
  'pelvisAt', 'pelvisR', 'chestAt', 'chestR', 'lCalf', 'rCalf', 'lCalfR', 'rCalfR', 'packTurn', 'lPistonA', 'lPistonB', 'rPistonA', 'rPistonB', 'lClawA', 'lClawB', 'rClawA', 'rClawB']
// radii (girths) of the limbs and trunk: w<Part>, apart from the joints' names; bodyS the size against 1.7 m
// fUpper, fLower: the finishes (materials.js ids) of the clothes on the body and arms and on the legs, by kind
// (outfits.js kindFinishes): cloth on Earth and indoors, Drift's suit on Titan's streets, the shell on an android
const SCALARS = ['wHip', 'wChest', 'wShoulder', 'wPelvis', 'wNeck', 'wUpper', 'wElbow', 'wWrist', 'wHand', 'wThigh', 'wKnee', 'wAnkle', 'wShoe', 'wWaist', 'wHem', 'wStrap', 'wCollar', 'wBelt', 'wBand', 'wShinBand', 'wSole', 'wHead', 'bodyS', 'fUpper', 'fLower']
/** Every parameter of one person (vectors and scalars); colours are the SLOTS. */
export const PARAMS = Object.freeze([...VECTORS, ...SCALARS, ...SLOTS])

const mat = (color, finish, child, emit = 0) => ({ type: 'material', params: { color, finish, ...(emit ? { emit } : {}) }, child })
const taper = (start, end, r1, r2, color, finish = 'rubber') => mat(color, finish, { type: 'taper', params: { start, end, r1, r2 } })
const blob = (radii, color, finish = 'rubber', translate = 0) => mat(color, finish, { type: 'ellipsoid', params: { radii }, ...(translate ? { transform: { translate } } : {}) })
const ring = (major, minor, color, finish, at = 0, rotate = 0, emit = 0) => mat(color, finish, { type: 'torus', params: { major, minor }, ...(at || rotate ? { transform: { ...(at ? { translate: at } : {}), ...(rotate ? { rotate } : {}) } } : {}) }, emit)
const slab = (size, color, finish, at = 0, round = 0.004, emit = 0) => mat(color, finish, { type: 'box', params: { size, round }, ...(at ? { transform: { translate: at } } : {}) }, emit)
const scaled = (v, k) => ({ expr: 'mul', args: [v, k] })
const smooth = (k, children) => ({ type: 'smoothUnion', k, children })
const union = (children) => ({ type: 'union', children })
// head-frame offsets are fractions of the head's radii (headR: x, y, z)
const inHead = (k) => scaled('headR', k)
// frames: the head (turned with the gaze), the chest and the pelvis (turned with the body, scaled by bodyS: the
// offsets in them are metres of a 1.7 m person), a point (turned with the body, not scaled)
const headF = (child) => ({ type: 'transform', transform: { translate: 'capAt', rotate: 'capTurn' }, child })
const chestF = (child) => ({ type: 'transform', transform: { translate: 'chest', rotate: 'bodyTurn', scale: 'bodyS' }, child })
const pelvisF = (child) => ({ type: 'transform', transform: { translate: 'pelvis', rotate: 'bodyTurn', scale: 'bodyS' }, child })
const at = (point, child, rotate = 'bodyTurn') => ({ type: 'transform', transform: { translate: point, rotate }, child })
// a lit part: Drift's suit lights, android rings and slits, knee lamps (the 'lamp' finish glows by the lamps' level)
const LIT = 1.6

/**
 * The parts of a person at a level: { name: node } in the person's scope (PARAMS as variables). The near level
 * has elbows, hands, shoes, a neck, the hood's opening and the bag's strap; the mid level one or two primitives
 * a limb. The same parameters drive both. Drift City's kinds (outfits.js) are parts of the same person: the
 * loper's suit kit, the glider's cape, the android's shell, the exoskeleton's frame.
 */
export function personParts(level = 'near') {
  const near = level === 'near'
  // The upper garment must meet the coat at its waist seam.
  const waist = { expr: 'max', args: ['wPelvis', scaled('wHip', near ? 0.78 : 0.9)] }
  // the clothes' finishes are parameters of the person (fUpper, fLower): one part, cloth or suit by kind
  const UP = { var: 'fUpper' },
    LOW = { var: 'fLower' }
  // joints blend as Drift's do (pedHuman): the leg's thigh and shin by 0.05, the arm's by 0.02, the trunk by 0.06
  const arm = (s) =>
    near
      ? smooth(0.02, [taper(s + 'Shoulder', s + 'Elbow', 'wUpper', 'wElbow', 'upper', UP), taper(s + 'Elbow', s + 'Wrist', 'wElbow', 'wWrist', 'upper', UP), taper(s + 'Wrist', s + 'Hand', 'wHand', scaled('wHand', 0.75), 'skin')])
      : taper(s + 'Shoulder', s + 'Wrist', 'wUpper', 'wWrist', 'upper', UP)
  // the thigh first: its frame is the leg's (c.q in the finishes: the distance down the leg for the dust)
  const leg = (s) =>
    near
      ? smooth(0.04, [
          taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'lower', LOW),
          taper(s + 'Knee', s + 'Ankle', 'wKnee', 'wAnkle', 'lower', LOW),
          // the calf swells below the knee (Drift: an ellipsoid 0.28 of the way down the shin, a little behind)
          at(s + 'Calf', blob(s + 'CalfR', 'lower', LOW), s + 'ShinTurn'),
          taper(s + 'Heel', s + 'Toe', 'wShoe', scaled('wShoe', 0.85), 'shoe'),
        ])
      : // the shin to the ankle and a foot of its own: a shin straight to the toe leaned 22 degrees forward and read
        // as a knee bent backwards (digitigrade) at phone size, and the far bake (from this level) kept that look
        smooth(0.04, [taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'lower', LOW), taper(s + 'Knee', s + 'Ankle', 'wKnee', 'wAnkle', 'lower', LOW), taper(s + 'Heel', s + 'Toe', 'wShoe', scaled('wShoe', 0.85), 'shoe')])
  // the android's shell limbs (Drift pedFigure kind 1): lacquer or metal, a lit lamp at the knee
  const shellArm = (s) =>
    near
      ? smooth(0.01, [at(s + 'Shoulder', blob([0.078, 0.078, 0.078], 'coat', 'shell'), 0), taper(s + 'Shoulder', s + 'Elbow', 'wUpper', 'wElbow', 'coat', 'shell'), taper(s + 'Elbow', s + 'Wrist', 'wElbow', 'wWrist', 'coat', 'shell'), taper(s + 'Wrist', s + 'Hand', 'wWrist', 'wHand', 'coat', 'shell')])
      : taper(s + 'Shoulder', s + 'Hand', 'wUpper', 'wHand', 'coat', 'shell')
  const shellLeg = (s) =>
    near
      ? union([taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'coat', 'shell'), taper(s + 'Knee', s + 'Ankle', scaled('wKnee', 0.95), 'wAnkle', 'coat', 'shell'), taper(s + 'Heel', s + 'Toe', 'wShoe', scaled('wShoe', 0.85), 'coat', 'shell'), at(s + 'Knee', blob([0.06, 0.06, 0.06], 'light', 'lamp'), 0)])
      : union([taper(s + 'Hip', s + 'Knee', 'wThigh', 'wKnee', 'coat', 'shell'), taper(s + 'Knee', s + 'Ankle', 'wKnee', 'wAnkle', 'coat', 'shell'), taper(s + 'Heel', s + 'Toe', 'wShoe', scaled('wShoe', 0.85), 'coat', 'shell')])
  // the exoskeleton's legs (Drift kind 0): painted frame, a piston behind each leg from thigh to shin, a knee lamp,
  // two toes splayed from the ankle
  const exoLeg = (s) =>
    near
      ? union([
          taper(s + 'Hip', s + 'Knee', 0.07, 0.05, 'lower', 'fitting'),
          taper(s + 'Knee', s + 'Ankle', 0.05, 0.035, 'lower', 'fitting'),
          taper(s + 'PistonA', s + 'PistonB', 0.02, 0.02, 'coat', 'fitting'),
          taper(s + 'Ankle', s + 'ClawA', 0.035, 0.022, 'lower', 'fitting'),
          taper(s + 'Ankle', s + 'ClawB', 0.035, 0.022, 'lower', 'fitting'),
          at(s + 'Knee', mat('light', 'lamp', { type: 'ellipsoid', params: { radii: [0.075, 0.075, 0.075] } }, LIT), 0),
        ])
      : union([taper(s + 'Hip', s + 'Knee', 0.07, 0.05, 'lower', 'fitting'), taper(s + 'Knee', s + 'Ankle', 0.05, 0.035, 'lower', 'fitting'), taper(s + 'Heel', s + 'Toe', 0.035, 0.022, 'lower', 'fitting')])
  const parts = {
    // the trunk as Drift builds it (pedHuman): a pelvis and a chest as ellipsoids, an abdomen between them, blended
    Torso: smooth(
      0.06,
      near
        ? [
            at('pelvisAt', blob('pelvisR', 'lower', LOW)),
            taper('pelvisAt', 'chestAt', waist, scaled('wChest', 0.86), 'upper', UP),
            at('chestAt', blob('chestR', 'upper', UP)),
            taper('lShoulder', 'rShoulder', 'wShoulder', 'wShoulder', 'upper', UP),
            taper('chest', 'neck', 'wNeck', scaled('wNeck', 0.9), 'skin'),
          ]
        : [taper('pelvisAt', 'chestAt', waist, scaled('wChest', 0.9), 'upper', UP), at('chestAt', blob('chestR', 'upper', UP))],
    ),
    Head: { type: 'transform', transform: { translate: 'head', rotate: 'headTurn' }, child: smooth(0.012, [blob(inHead([0.9, 1.12, 1]), 'skin'), blob(inHead([0.98, 0.92, 1.02]), 'hair', 'rubber', inHead([0, 0.24, -0.16]))]) },
    ArmL: arm('l'),
    ArmR: arm('r'),
    LegL: leg('l'),
    LegR: leg('r'),
    // a long coat's skirt: from the waist to the hem (the hem a point of the secondary physics when near)
    Skirt: mat('coat', 'cloth', { type: 'cone', params: { start: 'waist', end: 'hem', r1: 'wWaist', r2: 'wHem' } }),
    // Drift's felt hat (propPerson): a brim and a crown
    Hat: headF(union([mat('hat', 'cloth', { type: 'cylinder', params: { start: inHead([0, 0.46, -0.05]), end: inHead([0, 0.54, -0.05]), r1: scaled('wHead', 1.5) } }), blob(inHead([0.92, 0.52, 0.84]), 'hat', 'cloth', inHead([0, 0.86, -0.05]))])),
    // a hood: a shell open at the face (near), a cowl behind the head (mid)
    Hood: headF(
      near
        ? { type: 'smoothSubtract', k: 0.02, children: [blob(inHead([1.22, 1.25, 1.2]), 'coat', 'cloth', inHead([0, 0.08, -0.18])), blob(inHead([0.95, 1.05, 1]), 'coat', 'cloth', inHead([0, 0, 0.62]))] }
        : blob(inHead([1.18, 1.2, 1.05]), 'coat', 'cloth', inHead([0, 0.06, -0.3])),
    ),
    // the glider's sleek helmet and gold visor (Drift kind 3)
    Helmet: headF(blob(inHead([0.95, 1.08, 1.3]), 'upper', 'paint', inHead([0, 0.12, -0.15]))),
    Visor: headF(blob(inHead([0.8, 0.56, 0.66]), 'glass', 'visor', inHead([0, 0.02, 0.45]))),
    // a pack hangs from its top strap and swings behind the stride (packTurn: Drift's 0.16 rad, later than the bob)
    Pack: { type: 'transform', transform: { translate: 'packAt', rotate: 'packTurn' }, child: mat('coat', 'fitting', { type: 'box', params: { size: 'packSize', round: 0.04 } }) },
    Bag: { type: 'transform', transform: { translate: 'bagAt', rotate: 'bodyTurn' }, child: mat('hat', 'rubber', { type: 'box', params: { size: 'bagSize', round: 0.025 } }) },
    Box: { type: 'transform', transform: { translate: 'boxAt', rotate: 'bodyTurn' }, child: mat('card', 'rubber', { type: 'box', params: { size: 'boxSize', round: 0.008 } }) },
    // ---- the loper's suit kit (Drift kind 2) ----
    Bubble: headF(blob(inHead([1.42, 1.42, 1.42]), 'glass', 'visor', inHead([0, 0.16, 0.1]))),
    // a lit lamp on the chest; a retroreflective band round the chest that flares where it faces the eye
    Lamp: at('lampAt', slab([0.05, 0.022, 0.014], 'light', 'lamp', 0, 0.008, LIT)),
    Band: at('bandAt', ring('wBand', 0.016, 'band', 'band'), 0),
    BootL: taper('lHeel', 'lToe', 'wSole', scaled('wSole', 0.92), 'shoe', 'boot'),
    BootR: taper('rHeel', 'rToe', 'wSole', scaled('wSole', 0.92), 'shoe', 'boot'),
    // the glider's wing-cape: from the shoulders, streaming back in the hop (capeTurn)
    Cape: at('capeAt', mat('hat', 'cape', { type: 'box', params: { size: 'capeSize', round: 0.011 } }), 'capeTurn'),
    // a drone over a loper's shoulder: a body and a lit ring
    // a dark drone with a small lamp under it (a tan disc with a lit rim read as a plate floating over the head)
    Drone: at('droneAt', union([blob([0.08, 0.04, 0.08], 'lower', 'fitting'), mat('light', 'lamp', { type: 'ellipsoid', params: { radii: [0.03, 0.02, 0.03] }, transform: { translate: [0, -0.035, 0] } }, LIT)])),
    // ---- the android (Drift kind 1) ----
    ShellTorso: smooth(0.05, [
      pelvisF(blob([0.19, 0.12, 0.13], 'coat', 'shell', [0, 0.06, 0])),
      pelvisF(mat('coat', 'shell', { type: 'taper', params: { start: [0, 0.14, 0], end: [0, 0.3, 0], r1: 0.1, r2: 0.09 } })),
      chestF(blob([0.195, 0.165, 0.125], 'coat', 'shell', [0, -0.05, 0.005])),
      ...(near ? [chestF(mat('coat', 'shell', { type: 'taper', params: { start: [0, 0.08, 0], end: [0, 0.22, 0], r1: 0.045, r2: 0.04 } }))] : []),
    ]),
    ShellArmL: shellArm('l'),
    ShellArmR: shellArm('r'),
    ShellLegL: shellLeg('l'),
    ShellLegR: shellLeg('r'),
    // the masked head: skull and jaw (the head's frame is the mask finish's: plates, a grille, a nose ridge)
    ShellHead: headF(near ? smooth(0.04, [blob(inHead([0.86, 1.12, 0.95]), 'coat', 'mask'), blob(inHead([0.59, 0.63, 0.77]), 'coat', 'mask', inHead([0, -0.54, 0.27]))]) : blob(inHead([0.86, 1.15, 0.97]), 'coat', 'mask', inHead([0, -0.08, 0.05]))),
    // the lit visor bar across the front of the masked face only (a slit all round the head lit the back as well,
    // and from behind with the halo it read as a face: docs/market-critique-20261216.md, B2), the crest over the skull
    Slit: headF(mat('light', 'lamp', { type: 'ellipsoid', params: { radii: inHead([0.78, 0.11, 0.6]) }, transform: { translate: inHead([0, 0.1, 0.5]) } }, LIT)),
    Crest: headF(slab(inHead([0.07, 0.42, 0.88]), 'coat', 'shell', inHead([0, 0.86, -0.18]), 0.008)),
    Keel: chestF(slab([0.012, 0.12, 0.025], 'light', 'lamp', [0, -0.04, 0.118], 0.006, LIT)),
    Rings: union([chestF(ring(0.052, 0.012, 'light', 'lamp', [0, 0.14, 0], 0, LIT)), pelvisF(ring(0.112, 0.014, 'light', 'lamp', [0, 0.2, 0], 0, LIT))]),
    // half the androids: a dark ring behind the head (unlit: a lit one read as a face from behind)
    Halo: headF(ring(scaled('wHead', 2.1), 0.012, 'lower', 'fitting', inHead([0, 0, -1.13]), [90, 0, 0])),
    // ---- the exoskeleton (Drift kind 0) ----
    ExoLegL: exoLeg('l'),
    ExoLegR: exoLeg('r'),
    ExoFrame: union([
      pelvisF(slab([0.21, 0.045, 0.11], 'lower', 'fitting', 0, 0.025)),
      pelvisF(mat('lower', 'fitting', { type: 'taper', params: { start: [-0.23, 0.02, -0.1], end: [-0.21, 0.66, -0.1], r1: 0.03, r2: 0.022 } })),
      pelvisF(mat('lower', 'fitting', { type: 'taper', params: { start: [0.23, 0.02, -0.1], end: [0.21, 0.66, -0.1], r1: 0.03, r2: 0.022 } })),
      pelvisF(ring(0.2, 0.02, 'light', 'lamp', [0, 0.82, 0], 0, LIT)),
    ]),
    // ---- Drift's people indoors (propPerson): a scarf, a beard ----
    Scarf: union([at('collarAt', ring('wCollar', scaled('wCollar', 0.45), 'hat', 'cloth')), chestF(slab([0.035, 0.13, 0.012], 'hat', 'cloth', [0.05, -0.12, 0.155], 0.006))]),
    Beard: headF(blob(inHead([0.64, 0.55, 0.64]), 'hair', 'rubber', inHead([0, -0.59, 0.33]))),
  }
  if (near) {
    parts.Strap = taper('rShoulder', 'bagAt', 'wStrap', 'wStrap', 'hat')
    parts.Collar = at('collarAt', ring('wCollar', scaled('wCollar', 0.27), 'coat', 'fitting'))
    parts.Belt = at('beltAt', ring('wBelt', scaled('wBelt', 0.16), 'coat', 'fitting'))
    parts.ShinL = at('lShin', ring('wShinBand', 0.014, 'band', 'band'), 'lShinTurn')
    parts.ShinR = at('rShin', ring('wShinBand', 0.014, 'band', 'band'), 'rShinTurn')
  }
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

const frac = (x) => x - Math.floor(x)
const hashOf = (p) => (j) => frac(Math.sin((p.k + 1) * 12.9898 + j * 78.233) * 43758.5453)
/** A setting from the old flag (true: Titan out of doors). */
const settingOf = (s) => (s === true ? 'titan' : s === false || s == null ? 'earth' : s)

/**
 * The look of person k in a setting ('earth', 'titan', 'titan-indoor'; outfits.js kindOf): { outfit (the kind,
 * outfits.js KINDS), features (FEATURE bits), kind (a body word for lists: child, heavy, tall, robot, adult) }.
 */
export function personLook(p, setting = 'earth') {
  const r = hashOf(p)
  const where = settingOf(setting)
  const outfit = kindOf(p, where, r)
  let f = 0
  for (const n of kindParts(p, outfit, where, r)) f |= BITS[n]
  const child = p.ident.age < 14
  return { outfit, features: f, setting: where, kind: outfit === 'android' || outfit === 'exo' ? 'robot' : child ? 'child' : p.body.weight > 0.68 ? 'heavy' : p.body.H > 1.8 ? 'tall' : 'adult' }
}

/**
 * Dress person p for a setting: its look, its palette, and its body shaped for the kind (outfits.js shapeBody: an
 * android's size and steps, an exoskeleton's legs, a glider's hop). Returns p.
 */
export function dressPerson(p, setting = 'earth') {
  p.dress = personLook(p, setting)
  shapeBody(p.body, p.dress.outfit)
  // the crowd's radius follows the kind's bulk (a pressure suit, an exoskeleton's frame, a taller shell), so two
  // suits do not pass through each other where two coats would touch
  if (p.r != null) p.r = (p.r0 ??= p.r) * (RADIUS_OF[p.dress.outfit] ?? 1)
  p.palette = personPalette(p, p.dress)
  return p
}

/** The palette of a person: SLOTS as linear RGB (0..1), from the character's HSL colours and its look. */
export function personPalette(p, look) {
  const c = p.colours
  // clothes of everyday wear: saturation held down (dyes, not paint)
  const rgb = (h) => hslToRgb(h[0], h[1], h[2])
  const cloth = (h) => hslToRgb(h[0], Math.min(h[1], 0.2 + 0.4 * h[1]), h[2])
  const top = cloth(c.top),
    coat = cloth(c.coat)
  const base = {
    skin: rgb(c.skin),
    upper: look.outfit === 'coat' ? coat : top,
    lower: rgb(c.legs),
    hair: rgb(c.hair),
    shoe: hslToRgb(0.08, 0.25, 0.08 + 0.15 * c.legs[2]),
    coat,
    hat: hslToRgb((c.top[0] + 0.33) % 1, 0.45, 0.35),
    glass: [0.05, 0.08, 0.1],
    card: [0.55, 0.4, 0.24],
    light: [1, 0.62, 0.28],
    band: [0.6, 0.62, 0.58],
  }
  const r = hashOf(p)
  if (look.setting === 'titan-indoor') return indoorPalette(base, c.top[0], r(11))
  if (look.outfit === 'casual' || look.outfit === 'coat') return base
  return kindPalette(look.outfit, base, r(12), r(13))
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

// an elbow by two-bone reach from shoulder S to hand C (lengths la, lb), bending toward (dx, dy, dz)
function elbowOf(e, S, C, la, lb, dx, dy, dz) {
  let cx = C[0] - S[0], cy = C[1] - S[1], cz = C[2] - S[2]
  let d = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1e-6
  const far = (la + lb) * 0.999
  if (d > far) {
    const k = far / d
    put(C, S[0] + cx * k, S[1] + cy * k, S[2] + cz * k)
    cx *= k; cy *= k; cz *= k
    d = far
  }
  const ux = cx / d, uy = cy / d, uz = cz / d
  const along = (la * la - lb * lb + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, la * la - along * along))
  const dot = dx * ux + dy * uy + dz * uz
  let px = dx - ux * dot, py = dy - uy * dot, pz = dz - uz * dot
  const pl = Math.sqrt(px * px + py * py + pz * pz) || 1
  put(e, S[0] + ux * along + (px / pl) * h, S[1] + uy * along + (py / pl) * h, S[2] + uz * along + (pz / pl) * h)
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
// the finish ids of a kind's clothes (outfits.js kindFinishes, by name), looked up once a kind
const finishCache = new Map()
function finishesOf(kind) {
  let f = finishCache.get(kind)
  if (!f) {
    const k = kindFinishes(kind)
    f = { upper: finishId(k.upper), lower: finishId(k.lower) }
    finishCache.set(kind, f)
  }
  return f
}
const DEG = 180 / Math.PI
/** The head's yaw against the body (rad): at most 55 degrees standing, 30 walking (biped.js BIPED.headYaw). */
export { HEAD_YAW, HEAD_YAW_WALK }

/**
 * Write a person's parameters into out (an object of PARAMS: arrays reused, numbers set): joints of the world pose
 * w (Float32Array of JOINT_COUNT * 3, the system's frame), the body b (gait.js bodyParams), heading (rad), look
 * yaw, the look (personLook: its outfit is the kind), the palette and the secondary motion (hem: the coat hem's swing
 * [forward, side] in metres; bag, the cape's free edge: points) or null;
 * t (s, the crowd's clock), ground (the ground's height under the person), speed (m/s), seed and phase (the
 * gait's, in cycles) for what moves on its own (a glider's cape and trailing legs, a pack's swing, a drone, an
 * android's head). Used for live slots each frame and for the bakes once.
 */
export function personSignals(out, w, b, { heading = 0, yaw = 0, look, palette, hem = null, bag = null, cape = null, carry = 0, t = 0, ground = null, speed = 0, seed = 0, phase = 0 }) {
  const H = b.H,
    Hg = b.girthH ?? H,
    wt = b.weight,
    s = Hg / 1.7
  const kind = look.outfit
  const bulk = PRESETS[kind]?.bulk ?? 1
  const names = ['pelvis', 'chest', 'neck', 'head', 'lShoulder', 'lElbow', 'lWrist', 'rShoulder', 'rElbow', 'rWrist', 'lHip', 'lKnee', 'lAnkle', 'lToe', 'rHip', 'rKnee', 'rAnkle', 'rToe']
  for (const n of names) set3(out, n, w, J[n])
  const sh = Math.sin(heading), ch = Math.cos(heading)
  const P = out.pelvis, C = out.chest
  const floor = ground ?? P[1] - b.leg
  // a glider in the hop: legs trail behind (Drift kind 3: hp.trail = 0.32 x fly, the feet 0.32 m back and up),
  // each leg turned back about its hip
  const fly = kind === 'glider' ? clamp01((P[1] - floor - b.leg * 0.97) / 0.25) : 0
  if (fly > 0) {
    const a = 0.45 * fly, ca = Math.cos(a), sa = Math.sin(a)
    for (const sd of ['l', 'r']) {
      const Hp = out[sd + 'Hip']
      for (const j of ['Knee', 'Ankle', 'Toe']) {
        const X = out[sd + j]
        const rx = X[0] - Hp[0], ry = X[1] - Hp[1], rz = X[2] - Hp[2]
        const f = rx * sh + rz * ch
        const f2 = f * ca + ry * sa, y2 = ry * ca - f * sa
        put(X, X[0] + (f2 - f) * sh, Hp[1] + y2, X[2] + (f2 - f) * ch)
      }
    }
  }
  // the arms of Drift's robots: an android holds its hands before it, trembling (pedFigure kind 1); a rider
  // holds the exoskeleton's grips (kind 0)
  if (kind === 'android' || kind === 'exo') {
    const k = H / 1.9
    for (const sd of ['l', 'r']) {
      const S = out[sd + 'Shoulder'],
        left = sd === 'l' ? 1 : -1
      const down = kind === 'android' ? 0.33 * (H / 1.9) : 0.385 * s,
        fwd = kind === 'android' ? 0.2 * k : 0.18 * s,
        side = kind === 'android' ? -0.04 * k : 0.03 * s
      // a faint servo hum in the hands (Drift's 0.005 m at 23 rad/s read as a shaking robot at phone size: 0.0015 m)
      const trem = kind === 'android' ? 0.0015 * Math.sin(t * 23 + seed) : 0
      const Wr = out[sd + 'Wrist']
      put(Wr, S[0] + left * side * ch + sh * fwd, S[1] - down + trem, S[2] - left * side * sh + ch * fwd)
      elbowOf(out[sd + 'Elbow'], S, Wr, b.upperArm, b.foreArm, -sh + left * 0.3 * ch, -0.3, -ch - left * 0.3 * sh)
    }
  }
  // hands: on from the wrist along the forearm
  for (const sd of ['l', 'r']) {
    const e = out[sd + 'Elbow'],
      wr = out[sd + 'Wrist']
    const dx = wr[0] - e[0], dy = wr[1] - e[1], dz = wr[2] - e[2]
    const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    const h = HAND * Hg
    put(V(out, sd + 'Hand'), wr[0] + (dx / L) * h, wr[1] + (dy / L) * h, wr[2] + (dz / L) * h)
    // the heel: under and behind the ankle (the shoe from heel to toe)
    const a = out[sd + 'Ankle'],
      tt = out[sd + 'Toe']
    put(V(out, sd + 'Heel'), a[0] - (tt[0] - a[0]) * 0.18, a[1] - b.ankle * 0.45, a[2] - (tt[2] - a[2]) * 0.18)
    // the toe a little down to the sole
    tt[1] = Math.max(tt[1] - b.ankle * 0.35, a[1] - b.ankle * 0.6)
  }
  // the parameters of features a person does not have are left as they were (their regions are not drawn), so
  // the program does not pose them again
  const f = look.features
  // an android turns its head in steps (Drift: 0.35 rad steps, about a fifth of a hertz), each step a quick eased turn
  // of about 0.15 s, not a jump from one frame to the next
  let jerk = 0
  if (kind === 'android') {
    const x = Math.sin(t * 0.31 + seed) * 2.5 + 0.5, f = Math.floor(x), u = Math.min(1, (x - f) / 0.12)
    jerk = 0.35 * (f - 1 + u * u * (3 - 2 * u))
  }
  // the head's yaw against the body: at most 55 degrees standing and 30 walking (a person looks where they go). Up to
  // 130 degrees (a look of 69 and an android's step of 60) turned heads to the back over the shoulder, and a walker
  // read as walking backwards (docs/market-critique-20261216.md, section 2)
  const lim = HEAD_YAW - (HEAD_YAW - HEAD_YAW_WALK) * clamp01(speed / 0.8)
  const rel = Math.max(-lim, Math.min(lim, yaw + jerk))
  put(V(out, 'headTurn'), 0, ((heading + rel) * 180) / Math.PI, 0)
  put(V(out, 'capAt'), out.head[0], out.head[1], out.head[2])
  put(V(out, 'capTurn'), 0, out.headTurn[1], 0)
  put(V(out, 'bodyTurn'), 0, (heading * 180) / Math.PI, 0)
  out.bodyS = kind === 'android' ? H / 1.7 : s
  let lap = 0
  if (f & FEATURE.Skirt) {
    // the waist: a little above the pelvis
    put(V(out, 'waist'), P[0], P[1] + (C[1] - P[1]) * 0.25, P[2])
    const W = out.waist, lk = out.lKnee, rk = out.rKnee
    // The lap gradually takes the weight of the garment as both thighs rise.
    const drop = P[1] - Math.min(lk[1], rk[1])
    const u = clamp01((0.20 * H - drop) / (0.12 * H))
    lap = u * u * (3 - 2 * u)
    // Free cloth hangs to mid thigh. A wide stride takes up slack and
    // raises the hem, leaving less cloth free to swing on the pendulum.
    const kx = lk[0] - rk[0], kz = lk[2] - rk[2]
    const spread = Math.sqrt(kx * kx + kz * kz) / standingHem(b)
    const slack = clamp01((2 - spread) / 0.9)
    const reach = lap + (1 - lap) * (0.43 + 0.17 * slack)
    let x = reach * ((lk[0] + rk[0]) * 0.5 - P[0])
    let z = reach * ((lk[2] + rk[2]) * 0.5 - P[2])
    const side = (x * ch - z * sh) * (1 - lap) * 0.35
    x += P[0] - ch * side
    z += P[2] + sh * side
    const y = P[1] + reach * ((lk[1] + rk[1]) * 0.5 - P[1])
    if (hem && lap < 1) {
      const fw = hem[0], sd = hem[1]
      const swing = Math.sqrt(fw * fw + sd * sd)
      const k = (1 - lap) * Math.min(0.35 * slack, 0.03 * H / Math.max(swing, 1e-6))
      x += k * (sh * fw + ch * sd)
      z += k * (ch * fw - sh * sd)
    }
    // never longer than the coat
    const dx = x - W[0], dy = y - W[1], dz = z - W[2]
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz), max = 0.36 * H
    const k = d > max ? max / d : 1
    put(V(out, 'hem'), W[0] + dx * k, W[1] + dy * k, W[2] + dz * k)
  }
  if (f & FEATURE.Pack) {
    if (kind === 'exo') {
      // the exoskeleton's power pack, behind the rider on the frame
      put(V(out, 'packAt'), P[0] - sh * 0.23, P[1] + 0.34, P[2] - ch * 0.23)
      put(V(out, 'packSize'), 0.15, 0.2, 0.07)
      put(V(out, 'packTurn'), 0, heading * DEG, 0)
    } else {
      // it hangs from its top strap (Drift: the pivot 0.17 m over the pack's middle and 0.04 m in front of it)
      // and swings about it behind the bob, a quarter-period late: 0.16 rad x sin(2 ph - 1.9), ph the gait phase
      // in radians; the swing turns the pack about the body's x axis (packTurn x, then the heading)
      // (its middle 0.11 H x bulk behind the chest: clear of the back through the swing)
      const back = 0.11 * Hg * bulk
      const hang = 0.17 * s, aft = 0.04 * s
      const sw = 0.16 * Math.sin(4 * Math.PI * phase - 1.9), cs = Math.cos(sw), ss = Math.sin(sw)
      const pivot = [C[0] - sh * (back - aft), C[1] - 0.12 * Hg + hang, C[2] - ch * (back - aft)]
      const y = -hang * cs + aft * ss, z = -hang * ss - aft * cs
      put(V(out, 'packAt'), pivot[0] + sh * z, pivot[1] + y, pivot[2] + ch * z)
      put(V(out, 'packSize'), 0.16 * s, 0.2 * s, 0.075 * s)
      put(V(out, 'packTurn'), sw * DEG, heading * DEG, 0)
    }
  }
  if (f & FEATURE.Bag) {
    const rs = out.rShoulder
    if (bag) put(V(out, 'bagAt'), bag[0], bag[1], bag[2])
    else put(V(out, 'bagAt'), rs[0] - ch * 0.07 * s, rs[1] - 0.4 * s, rs[2] + sh * 0.07 * s)
    put(V(out, 'bagSize'), 0.12 * s, 0.1 * s, 0.045 * s)
  }
  if (f & FEATURE.Box) {
    // a carried box resting on the hands (the gait's under-grip): its bottom on the palms, its middle over the hands,
    // bobbing a little after the steps (two a cycle, a quarter of a step late). It sat between the wrists before and
    // the forearms went into its sides (docs/market-critique-20261216.md)
    const lw = out.lWrist, rw = out.rWrist, lh = out.lHand, rh = out.rHand
    const k = carry || 1
    const hy = 0.13 * s * k
    const lag = 0.008 * s * Math.sin(4 * Math.PI * phase - 2.2)
    put(V(out, 'boxAt'), (lw[0] + rw[0] + lh[0] + rh[0]) / 4, Math.max(lh[1], rh[1], lw[1], rw[1]) + hy + 0.022 * s + lag, (lw[2] + rw[2] + lh[2] + rh[2]) / 4)
    put(V(out, 'boxSize'), HALF_WIDTH * s * k, hy, HALF_DEPTH * s * k)
  }
  const hr = b.headR
  put(V(out, 'headR'), hr, hr, hr)
  out.wHead = hr
  const g = 0.9 + 0.5 * wt // girth from the build
  const lb = bulk ** 0.75 // legs: Drift's suits are puffy at the legs too
  out.wHip = 0.074 * Hg * g * bulk
  out.wChest = 0.08 * Hg * (0.92 + 0.35 * wt) * bulk
  // the bar between the shoulders no thicker than the upper arm: its round ends are the shoulders' outline
  out.wShoulder = 0.031 * Hg * (0.9 + 0.3 * wt) * bulk
  out.wNeck = 0.03 * Hg
  out.wUpper = 0.03 * Hg * (0.9 + 0.4 * wt) * bulk
  // the upper arm tapers to the elbow (0.03 to 0.021 H)
  out.wElbow = 0.021 * Hg * (0.9 + 0.3 * wt) * bulk
  out.wWrist = 0.02 * Hg * bulk
  out.wHand = kind === 'loper' ? 0.026 * Hg : handRadius(b)
  out.wThigh = 0.046 * Hg * g * lb
  out.wKnee = 0.034 * Hg * (0.9 + 0.3 * wt) * lb
  out.wAnkle = 0.025 * Hg * (kind === 'loper' ? 1.25 : 1)
  out.wShoe = (kind === 'loper' ? 0.036 : 0.03) * Hg
  out.wWaist = 0.105 * Hg * g
  const coat = kind === 'coat' && (f & FEATURE.Skirt)
  out.wPelvis = coat ? 0.90 * out.wWaist : 0
  // seated, the coat's hem spans the two thighs, not a standing coat's flare
  out.wHem = (1 - lap) * standingHem(b) + lap * 0.055 * Hg * g
  out.wStrap = 0.007 * Hg
  if (kind === 'android') {
    // Drift's android shell, x 1.12 (pedFigure kind 1)
    const k = H / 1.7
    Object.assign(out, { wUpper: 0.048 * k, wElbow: 0.04 * k, wWrist: 0.03 * k, wThigh: 0.085 * k, wKnee: 0.058 * k, wAnkle: 0.038 * k, wShoe: 0.045 * k })
  }
  // the trunk (Drift pedHuman): a pelvis ellipsoid a little over the hip joints, a chest ellipsoid under the
  // shoulders, both as wide as the girths
  put(V(out, 'pelvisAt'), P[0], coat ? out.waist[1] : P[1] + 0.08 * s, P[2])
  put(V(out, 'pelvisR'), out.wHip * 1.05, out.wHip * 0.72, out.wHip * 0.76)
  put(V(out, 'chestAt'), C[0] + sh * 0.01 * s, C[1] - 0.075 * s, C[2] + ch * 0.01 * s)
  put(V(out, 'chestR'), out.wChest * 1.12, out.wChest * 0.92, out.wChest * 0.72)
  // the shins: their turn (the calf, the shin bands) and the calf a little behind, 0.3 of the way down
  for (const sd of ['l', 'r']) {
    const K = out[sd + 'Knee'], A = out[sd + 'Ankle']
    const dx = A[0] - K[0], dy = A[1] - K[1], dz = A[2] - K[2]
    const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    put(V(out, sd + 'ShinTurn'), Math.acos(Math.max(-1, Math.min(1, dy / L))) * DEG, Math.atan2(dx, dz) * DEG, 0)
    put(V(out, sd + 'Calf'), K[0] + dx * 0.3 - sh * 0.012 * s, K[1] + dy * 0.3, K[2] + dz * 0.3 - ch * 0.012 * s)
    put(V(out, sd + 'CalfR'), out.wKnee * 0.92, out.wKnee * 1.55, out.wKnee * 0.97)
  }
  if (f & FEATURE.ExoLegL) {
    // the exoskeleton's pistons, behind each leg from a fifth down the thigh to a third down the shin, and two
    // toes splayed forward from the ankle (Drift kind 0)
    for (const sd of ['l', 'r']) {
      const Hp = out[sd + 'Hip'], K = out[sd + 'Knee'], A = out[sd + 'Ankle']
      const mx = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k]
      const a = mx(Hp, K, 0.2), c = mx(K, A, 0.35)
      put(V(out, sd + 'PistonA'), a[0] - sh * 0.07, a[1], a[2] - ch * 0.07)
      put(V(out, sd + 'PistonB'), c[0] - sh * 0.06, c[1], c[2] - ch * 0.06)
      for (const [n, tx] of [['ClawA', -0.035], ['ClawB', 0.035]])
        put(V(out, sd + n), A[0] + ch * tx + sh * 0.17, Math.max(floor + 0.022, A[1] - 0.05), A[2] - sh * tx + ch * 0.17)
    }
  }
  if (f & FEATURE.Bubble) {
    // the loper's kit (Drift kind 2): a collar ring under the bubble, a belt, the chest lamp, a band round the
    // chest and each shin that flares at night, weighted boots
    const N = out.neck
    put(V(out, 'collarAt'), N[0], N[1] - 0.01 * s, N[2])
    out.wCollar = 0.12 * s
    const kb = 0.22
    put(V(out, 'beltAt'), P[0] + (C[0] - P[0]) * kb, P[1] + (C[1] - P[1]) * kb, P[2] + (C[2] - P[2]) * kb)
    out.wBelt = out.wHip + (out.wChest - out.wHip) * kb + 0.006 * s
    const kl = 0.14
    put(V(out, 'lampAt'), C[0] + (P[0] - C[0]) * kl + sh * out.wChest * 0.97, C[1] + (P[1] - C[1]) * kl, C[2] + (P[2] - C[2]) * kl + ch * out.wChest * 0.97)
    const kc = 0.3
    put(V(out, 'bandAt'), C[0] + (P[0] - C[0]) * kc, C[1] + (P[1] - C[1]) * kc, C[2] + (P[2] - C[2]) * kc)
    out.wBand = out.wChest + (out.wHip - out.wChest) * kc + 0.004 * s
    for (const sd of ['l', 'r']) {
      const K = out[sd + 'Knee'], A = out[sd + 'Ankle']
      put(V(out, sd + 'Shin'), K[0] + (A[0] - K[0]) * 0.62, K[1] + (A[1] - K[1]) * 0.62, K[2] + (A[2] - K[2]) * 0.62)
    }
    out.wShinBand = out.wKnee + (out.wAnkle - out.wKnee) * 0.62 + 0.005 * s
    out.wSole = out.wShoe * 1.3
  }
  if (f & FEATURE.Scarf) {
    const N = out.neck
    put(V(out, 'collarAt'), N[0], N[1] - 0.02 * s, N[2])
    out.wCollar = 0.065 * s
  }
  if (f & FEATURE.Cape) {
    // the cape hangs from the top of the back (capeTop). Its free edge is a point of the cape's own physics (cape: the
    // system's XPBD chain near the eye, a damped pendulum at mid level; system.js capeStep): gravity, the air's drag
    // and the body's acceleration, held behind the back. Without that point (the bakes, a prop), it hangs as
    // Drift drew it at the speed given. Owner, 2026-12-15: "oddly behaved flappy things like capes".
    const T = capeTop(out, b, heading, look, [0, 0, 0])
    const Lc = CAPE_LENGTH * s
    let th = 0.12 + (1.15 - 0.12) * Math.max(fly, Math.min(1, speed / 3) * 0.6)
    if (cape) {
      const dx = cape[0] - T[0], dy = cape[1] - T[1], dz = cape[2] - T[2]
      th = Math.atan2(-(dx * sh + dz * ch), Math.max(1e-3, -dy))
    }
    th = Math.max(0, Math.min(1.25, th))
    const cd = [-sh * Math.sin(th), -Math.cos(th), -ch * Math.sin(th)]
    put(V(out, 'capeAt'), T[0] + cd[0] * Lc * 0.5, T[1] + cd[1] * Lc * 0.5, T[2] + cd[2] * Lc * 0.5)
    put(V(out, 'capeTurn'), (Math.PI / 2 + th) * DEG, heading * DEG, 0)
    put(V(out, 'capeSize'), (0.26 + 0.18 * fly) * s, 0.012, Lc * 0.5)
  }
  if (f & FEATURE.Drone) {
    // over the right shoulder, bobbing (Drift: 0.55 m out, 2.05 m up)
    put(V(out, 'droneAt'), P[0] - ch * 0.55 * s + sh * 0.15, floor + (2.05 + 0.07 * Math.sin(t * 2.1 + seed)) * s, P[2] + sh * 0.55 * s + ch * 0.15)
  }
  for (const n of SLOTS) {
    const c = palette[n] ?? [0.5, 0.5, 0.5]
    put(V(out, n), c[0], c[1], c[2])
  }
  const fin = finishesOf(kind)
  out.fUpper = fin.upper
  out.fLower = fin.lower
  return out
}

/** The cape's length (m, for a 1.7 m person). */
export const CAPE_LENGTH = 0.95
/** The top of a glider's cape: behind the chest (its back surface), a little under the shoulders. w: the pose's
 * joints, by name (out of personSignals) or as the Float32Array of joints (the system's frame); returns out. */
export function capeTop(w, b, heading, look, out = [0, 0, 0]) {
  const C = w.chest ?? [w[J.chest * 3], w[J.chest * 3 + 1], w[J.chest * 3 + 2]]
  const Hg = b.girthH ?? b.H, s = Hg / 1.7
  const bulk = PRESETS[look?.outfit]?.bulk ?? 1
  const back = 0.08 * Hg * (0.92 + 0.35 * b.weight) * bulk + 0.02 * s
  out[0] = C[0] - Math.sin(heading) * back
  out[1] = C[1] - 0.02 * s
  out[2] = C[2] - Math.cos(heading) * back
  return out
}

// ---- the reference person (bakes, defaults) ----

let standCache = null
/** The reference body (1.7 m, middle build) standing, facing +z: the parameters of the bakes and the defaults. */
export function standSignals() {
  if (standCache) return standCache
  const b = bodyParams(7, { age: 35, build: 0.45 })
  b.H = 1.7
  Object.assign(b, { leg: 0.53 * 1.7, thigh: 0.245 * 1.7, shin: 0.246 * 1.7, ankle: 0.039 * 1.7, foot: 0.13 * 1.7, hipW: 0.19 * 1.7 * 0.55, shoulderW: 0.215 * 1.7, torso: 0.29 * 1.7, neck: 0.06 * 1.7, headR: 0.065 * 1.7, upperArm: 0.172 * 1.7, foreArm: 0.157 * 1.7 })
  const w = new Float32Array(JOINT_COUNT * 3)
  poseInto(w, b, { walk: 0, t: 0, speed: 0 })
  const look = { outfit: 'casual', features: ALL_FEATURES }
  // colour slots coded by index: the bake reads the slot back from a primitive's colour
  const palette = Object.fromEntries(SLOTS.map((n, i) => [n, [i / 16, 0, 0]]))
  standCache = personSignals({}, w, b, { look, palette })
  standCache.body = b
  return standCache
}

/**
 * The baked meshes come in two groups, each from the same definition (the mid program) with the parts of its kinds:
 * 'people' (every kind but the robots) and 'robot' (the android and the exoskeleton with its rider). A part is in a
 * group when its feature bit is one the group's kinds can have. far: the parts a group keeps at the far level; dot:
 * the few that make a silhouette a few pixels high.
 */
const ROBOT_BITS = FEATURE.ShellTorso | FEATURE.Halo | FEATURE.ExoFrame
export const BAKE_GROUPS = Object.freeze({
  people: {
    far: (part) => !(FEATURE[part] & ROBOT_BITS) && !['Beard', 'Strap', 'Box'].includes(part),
    dot: (part) => ['Torso', 'Head', 'LegL', 'LegR', 'Skirt', 'Helmet', 'Bubble', 'Cape', 'Pack'].includes(part),
  },
  robot: {
    far: (part) => !!(FEATURE[part] & ROBOT_BITS) || ['Torso', 'Head', 'ArmL', 'ArmR', 'Pack', 'Hat'].includes(part),
    dot: (part) => ['ShellTorso', 'ShellHead', 'ShellLegL', 'ShellLegR', 'ExoLegL', 'ExoLegR', 'Torso', 'Head', 'Pack'].includes(part),
  },
})
/** The bake group of a kind. */
export const bakeGroupOf = (outfit) => (outfit === 'android' || outfit === 'exo' ? 'robot' : 'people')

/** The colour slot (index in SLOTS) a baked primitive was coded with (standSignals' palette). */
export const slotOfColour = (c) => Math.max(0, Math.min(SLOTS.length - 1, Math.round(c.x * 16)))

// ---- the bakes: the mid program's primitives, tessellated ----

/**
 * Tessellate the primitives of a person program (personProgram at the standing pose) into one mesh: tapers as
 * `sides`-sided frusta with flat caps, ellipsoids as spheres of `sides` x `rings`, boxes as boxes. Returns
 * { position, normal, wall (pivot xyz, part), panel (slot, feature, knee height and depth of a leg or 0, 0), index,
 * triangles }. The pivot of a leg
 * is its hip, of an arm its shoulder (the vertex stage swings the part about it); others their part's centre.
 * keep(part) chooses parts (the dot keeps few).
 */
export function tessellatePerson(program, { sides = 6, rings = 4, keep = () => true } = {}) {
  const pos = [], nor = [], wall = [], panel = [], index = []
  const stand = standSignals()
  // The mid field omits the neck. Its separate chest and head leave a gap
  // in the coarse bake. Use the chest's existing top fan to meet the head.
  const throat = stand.neck.map((x, i) => (x + stand.head[i]) * 0.5)
  // the pivot a part swings about: legs (code 1, 2) their hips, arms (3, 4) their shoulders, a skirt or cape (5) the
  // waist, the rest the pelvis
  const pivotOf = (part) => [stand.pelvis, stand.lHip, stand.rHip, stand.lShoulder, stand.rShoulder, stand.waist][PART[part]] ?? stand.pelvis
  for (const g of program.groups) {
    const part = g.shapes[0].layerId.split('/').pop()
    if (!keep(part)) continue
    // the hood's opening (a cut) is not tessellated: its shell is
    const shapes = g.op === 'smoothSubtract' || g.op === 'subtract' ? g.shapes.slice(0, 1) : g.shapes
    const code = PART[part] ?? 0,
      feature = FEATURE[part] ?? 0,
      pv = pivotOf(part)
    // a leg's knee (height and depth at the standing pose): the vertex stage bends the shin about it (panel z, w)
    const knee = code === 1 ? stand.lKnee : code === 2 ? stand.rKnee : null
    for (const s of shapes) {
      const slot = slotOfColour(s.color)
      const base = pos.length / 3
      const vert = (x, y, z, nx, ny, nz) => {
        pos.push(x, y, z)
        const l = Math.hypot(nx, ny, nz) || 1
        nor.push(nx / l, ny / l, nz / l)
        wall.push(pv[0], pv[1], pv[2], code)
        panel.push(slot, feature, knee ? knee[1] : 0, knee ? knee[2] : 0)
      }
      if (s.type === 'taper') frustum(vert, index, base, s.a, s.b, s.size.x, s.size.z, sides)
      else if (s.type === 'cone') frustum(vert, index, base, s.a, s.b, s.size.x, s.size.z, sides, 0)
      else if (s.type === 'torus') torus(vert, index, base, s.center, s.quat, s.size.x, s.size.y, Math.max(4, sides), 3)
      else if (s.type === 'ellipsoid') {
        const chest = part === 'Torso' && s.center.y > stand.waist[1]
        ellipsoid(vert, index, base, s.center, s.quat, s.size, sides, rings, chest ? throat : null)
      } else if (s.type === 'box') box(vert, index, base, s.center, s.quat, s.size)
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
  else (ux = Math.abs(ay)), (uy = -Math.sign(ay) * ax)
  let l = Math.hypot(ux, uy, uz)
  ux /= l; uy /= l; uz /= l
  const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux
  return [ux, uy, uz, vx, vy, vz]
}
function frustum(vert, index, base, a, b, r1, r2, n, reach = 0.35) {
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
      vert(c.x + nx * r + ax * k * reach, c.y + ny * r + ay * k * reach, c.z + nz * r + az * k * reach, nx + ax * slope, ny + ay * slope, nz + az * slope)
    }
  }
  // the caps: a capsule's reach out past the ends (a taper), or flat (a cone or cylinder)
  const cap = reach ? 1 : 0
  vert(a.x - ax * r1 * cap, a.y - ay * r1 * cap, a.z - az * r1 * cap, -ax, -ay, -az)
  vert(b.x + ax * r2 * cap, b.y + ay * r2 * cap, b.z + az * r2 * cap, ax, ay, az)
  const ca = base + 2 * n, cb = ca + 1
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    index.push(base + i, base + n + i, base + j, base + j, base + n + i, base + n + j)
    index.push(ca, base + i, base + j, cb, base + n + j, base + n + i)
  }
}
// a torus about its local y: n segments round, m round the tube
function torus(vert, index, base, c, q, R, r, n, m) {
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t)
    for (let j = 0; j < m; j++) {
      const u = (j / m) * 2 * Math.PI, cu = Math.cos(u), su = Math.sin(u)
      const p = rotate(q, (R + r * cu) * ct, r * su, (R + r * cu) * st)
      const nn = rotate(q, cu * ct, su, cu * st)
      vert(c.x + p[0], c.y + p[1], c.z + p[2], nn[0], nn[1], nn[2])
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = base + i * m + j, b = base + ((i + 1) % n) * m + j, c2 = base + i * m + ((j + 1) % m), d = base + ((i + 1) % n) * m + ((j + 1) % m)
      index.push(a, b, c2, b, d, c2)
    }
}
function rotate(q, x, y, z) {
  // v + 2 q.xyz x (q.xyz x v + w v)
  const tx = q.y * z - q.z * y + q.w * x, ty = q.z * x - q.x * z + q.w * y, tz = q.x * y - q.y * x + q.w * z
  return [x + 2 * (q.y * tz - q.z * ty), y + 2 * (q.z * tx - q.x * tz), z + 2 * (q.x * ty - q.y * tx)]
}
function ellipsoid(vert, index, base, c, q, r, n, m, top) {
  for (let j = 0; j <= m; j++) {
    const phi = (j / m) * Math.PI, sp = Math.sin(phi), cp = Math.cos(phi)
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI
      const ux = sp * Math.cos(t), uy = cp, uz = sp * Math.sin(t)
      if (top && j === 0) {
        vert(top[0], top[1], top[2], 0, 1, 0)
        continue
      }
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
