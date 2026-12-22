import { compileField } from '../../../src/engine/field-program.js'
import { bodyParams, JOINT_COUNT, poseInto } from '../../../src/engine/characters/gait.js'
import { shapeBody } from '../../../src/engine/characters/outfits.js'
import {
  coatClearance,
  FEATURE,
  HEAD_YAW,
  personParts,
  personSignals,
} from '../../../src/engine/characters/person-field.js'

// These flags enable whole sets of parts in the shared near field. The loper's
// pressure bubble replaces the head. The android has its own shell and limbs.
const wear = {
  coat: FEATURE.Torso | FEATURE.LegL | FEATURE.Head | FEATURE.Skirt | FEATURE.Scarf,
  suit: FEATURE.Torso | FEATURE.LegL | FEATURE.Bubble | FEATURE.Pack,
  android: FEATURE.ShellTorso | FEATURE.Halo,
}

// Linear RGB. The scarf and the suit's reflectors carry the contrasting trim.
const dye = [
  [0.89, 0.35, 0.042],
  [0.024, 0.29, 0.32],
  [0.76, 0.078, 0.031],
]
const ivory = [0.88, 0.72, 0.47],
  leather = [0.038, 0.027, 0.026]
function colours(kind, seed) {
  const i = Math.abs(seed | 0) % dye.length
  const cloth = dye[i],
    trim = i === 1 ? dye[0] : ivory
  const shell = i === 0 ? ivory : cloth
  return {
    skin:
      kind === 'coat'
        ? [
            [0.72, 0.4, 0.22],
            [0.37, 0.16, 0.084],
            [0.57, 0.26, 0.13],
          ][i]
        : leather,
    hair: [
      [0.055, 0.021, 0.015],
      [0.024, 0.014, 0.012],
      [0.28, 0.21, 0.15],
    ][i],
    upper: cloth,
    coat: kind === 'android' ? shell : kind === 'suit' ? trim : cloth,
    lower: kind === 'android' ? [0.56, 0.27, 0.083] : kind === 'suit' ? cloth : [0.032, 0.06, 0.084],
    hat: trim,
    shoe: leather,
    glass: [0.012, 0.065, 0.085],
    band: kind === 'suit' ? [0.24, 0.15, 0.077] : trim,
    light: i === 0 ? [0.18, 0.94, 1] : [1, 0.51, 0.08],
  }
}

// Keep the crowd model's hair and scarf. Separate the gloves from its skin
// slot and add small landmarks in the moving head frame for close approaches.
function coatDetails(parts, radius) {
  for (const arm of [parts.ArmL, parts.ArmR]) {
    const hand = arm.children.find((part) => part.params.color === 'skin')
    hand.params.color = 'shoe'
  }
  const scale = (xyz) => xyz.map((c) => c * radius)
  const oval = (at, size, color) => ({
    type: 'ellipsoid',
    transform: { translate: scale(at) },
    params: { radii: scale(size), color },
  })
  const seam = (a, b, r, c) => ({
    type: 'material',
    params: { color: c, finish: 'cloth' },
    child: {
      type: 'taper',
      params: { start: a, end: b, r1: r, r2: r },
    },
  })
  // A wrapped scarf swept across the front and toggles on the coat.
  parts.Scarf.children.pop()
  parts.Lapels = {
    type: 'transform',
    transform: { translate: 'chest', rotate: 'bodyTurn', scale: 'bodyS' },
    child: {
      type: 'union',
      children: [
        seam([-0.11, 0.08, 0.06], [0.074, 0.011, 0.116], 0.038, 'hat'),
        seam([0.117, 0.074, 0.045], [-0.068, -0.018, 0.143], 0.037, 'hat'),
        seam([-0.065, -0.018, 0.143], [-0.096, -0.223, 0.167], 0.032, 'hat'),
        ...[0, 1, 2].map((j) =>
          seam(
            [-0.028, -0.087 * j - 0.108, 0.147 + 0.015 * j],
            [0.046, -0.087 * j - 0.108, 0.147 + 0.015 * j],
            0.012,
            'shoe',
          ),
        ),
      ],
    },
  }
  parts.Face = {
    type: 'transform',
    transform: { translate: 'head', rotate: 'headTurn' },
    child: {
      type: 'union',
      children: [
        ...[-1, 1].flatMap((k) => [
          oval([k * 0.33, 0.045, 0.92], [0.144, 0.081, 0.058], ivory),
          oval([k * 0.318, 0.048, 0.976], [0.065, 0.077, 0.037], 'hair'),
          oval([k * 0.31 - 0.018, 0.081, 1.009], [0.018, 0.021, 0.011], ivory),
          oval([k * 0.34, 0.21, 0.915], [0.163, 0.04, 0.029], 'hair'),
          oval([k * 0.69, -0.0, 0.6], [0.127, 0.46, 0.145], 'hair'),
        ]),
        oval([-0.19, 0.658, 0.724], [0.49, 0.18, 0.145], 'hair'),
        oval([0.36, 0.63, 0.696], [0.31, 0.23, 0.15], 'hair'),
        oval([0, -0.12, 0.97], [0.105, 0.165, 0.139], 'skin'),
        oval([0, -0.44, 0.905], [0.154, 0.026, 0.025], [0.29, 0.032, 0.025]),
      ],
    },
  }
}

/** One local field in metres, standing on y=0 and facing +Z.
 * pose takes seconds, yaw in radians toward +X, and a 0..1 conversation gesture. */
export function settler(kind, seed = 0) {
  if (!Object.hasOwn(wear, kind)) throw RangeError('Unknown settler ' + kind)
  const accessories = kind === 'coat' ? (seed % 3 === 1 ? FEATURE.Hood | FEATURE.Bag : FEATURE.Hat) : 0
  const look = { outfit: kind === 'suit' ? 'loper' : kind, features: wear[kind] | accessories }
  const body = shapeBody(bodyParams(seed, { gravity: 1.35 }), look.outfit)
  const palette = colours(kind, seed)
  const joints = new Float32Array(JOINT_COUNT * 3)
  const handClearance = kind === 'coat' ? coatClearance(body) : 0
  const channels = {}
  let ground = 0
  function sample(t, lookYaw = 0, gesture = 0) {
    const yaw = Math.min(HEAD_YAW, Math.max(-HEAD_YAW, lookYaw))
    const emphasis = Math.max(0, Math.min(1, gesture))
    const pitch = (seed === 1 || seed === 2 ? -0.18 : 0) + 0.065 * emphasis * Math.sin(t * 3 + seed)
    poseInto(joints, body, {
      t,
      lookYaw: yaw,
      lookPitch: pitch,
      talk: 0.35 * emphasis,
      gesture: emphasis,
      // About 5% of the gait's knee bend leaves room to breathe without
      // reaching full leg extension and lifting a foot off the floor.
      sit: 0.13,
      handClearance,
      groundL: ground,
      groundR: ground,
    })
    personSignals(channels, joints, body, { t, yaw, seed, look, palette, ground })
    if (kind === 'coat' && channels.bagAt) {
      channels.bagAt[0] += 0.09 * channels.bodyS
      channels.bagAt[2] += 0.2 * channels.bodyS
    }
    // The android's usual street scan would turn it away from the speaker.
    for (const turn of [channels.capTurn, channels.headTurn]) {
      turn[0] = (pitch * 180) / Math.PI
      turn[1] = (yaw * 180) / Math.PI
    }
    return channels
  }

  // The gait plants a skeleton. Raise it by the fitted shoe's sole depth once.
  const { lHeel, lToe, wShoe, wSole } = sample(0)
  ground = Math.max((wSole ?? wShoe) - lHeel[1], (wSole ? 0.92 * wSole : 0.85 * wShoe) - lToe[1])

  // Compile only the dressed parts so hidden gear never enters the GPU list,
  // hit tests or bounds. Each part retains its Lucid layer and material.
  const defs = personParts('near')
  for (const id in defs) if (!(FEATURE[id] & look.features)) delete defs[id]
  if (kind === 'coat') coatDetails(defs, body.headR)
  if (kind === 'suit') {
    // The battery hatch and brass retaining rails follow the pack, not the torso.
    const panel = (x, y, w, h, colour, finish = 'fitting') => ({
      type: 'material',
      params: { color: colour, finish },
      child: {
        type: 'box',
        params: { size: [w, h, 0.009], round: 0.004 },
        transform: { translate: [x, y, -0.078] },
      },
    })
    defs.Battery = {
      type: 'transform',
      transform: { translate: 'packAt', rotate: 'packTurn', scale: 'bodyS' },
      child: {
        type: 'union',
        children: [
          panel(0, 0.03, 0.081, 0.093, 'shoe'),
          ...[-1, 1].map((k) => panel(0.105 * k, 0, 0.009, 0.168, 'lower')),
          ...[0, 1, 2, 3].map((i) => panel(0, i * 0.03 - 0.024, 0.063, 0.006, 'band')),
          panel(0, -0.126, 0.07, 0.012, 'light', 'lamp'),
        ],
      },
    }
    const stripe = (y, r, c) => ({
      type: 'material',
      params: { color: c, finish: 'fitting' },
      child: { type: 'torus', params: { major: r, minor: 0.008 }, transform: { translate: [0, y, 0.011] } },
    })
    defs.HelmetSeal = {
      type: 'transform',
      transform: { translate: 'capAt', rotate: 'capTurn', scale: 'bodyS' },
      child: {
        type: 'union',
        children: [
          stripe(0.115, 0.126, 'lower'),
          stripe(-0.084, 0.125, 'shoe'),
          stripe(-0.1, 0.11, 'band'),
        ],
      },
    }
    defs.Earphones = {
      type: 'transform',
      transform: { translate: 'capAt', rotate: 'capTurn', scale: 'bodyS' },
      child: {
        type: 'union',
        children: [-1, 1].map((k) => ({
          type: 'material',
          params: { color: 'coat', finish: 'fitting' },
          child: {
            type: 'ellipsoid',
            transform: { translate: [k * 0.15, 0, -0.012] },
            params: { radii: [0.026, 0.073, 0.076] },
          },
        })),
      },
    }
  }
  const root = { type: 'union', children: Object.keys(defs).map((id) => ({ type: 'ref', id })) }
  const program = compileField({ fieldVersion: 1, defs, root, channels: sample(0) })
  return { program, pose: (t, lookYaw = 0, gesture = 0) => program.update(sample(t, lookYaw, gesture)) }
}
