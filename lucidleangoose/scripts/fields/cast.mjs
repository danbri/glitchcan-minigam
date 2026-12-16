// All eight are adults. Shape and pose are art direction. The profiles
// do not set state, behaviour, strength, nutrition or capacity.
import { adults } from './greeting.mjs'
import { sitter } from './sitters.mjs'

const [a, b] = adults
const neutral = { shift: false, turn: [0, 0, 0], reach: 0.38 }
const hollow = {
  muscle: 0.86,
  upperArm: 0.71,
  deltoid: 0.78,
  glute: 0.82,
  quad: 0.74,
  waist: 0.052,
  abdomen: 0.049,
  thigh: 0.028,
  seat: 0.032,
  seatDepth: 0.017,
  flank: 0.31,
  calf: 0.76,
}
const full = {
  muscle: 1.06,
  waist: 0.09,
  abdomen: 0.068,
  cover: 0.027,
  wrap: { width: 0.133, depth: 0.103, front: 0.136 },
  belly: { width: 0.129, height: 0.108, depth: 0.089, forward: 0.055, drop: 0.012 },
  thigh: 0.072,
  seat: 0.079,
  seatDepth: 0.062,
  calf: 1.22,
  flank: 0.72,
}
const power = {
  muscle: 1.36,
  upperArm: 1.73,
  deltoid: 1.69,
  quad: 1.32,
  lat: 1.65,
  glute: 1.25,
  traps: 1.76,
  waist: 0.066,
  abdomen: 0.059,
  thigh: 0.04,
  seat: 0.037,
  calf: 1.35,
}

export const cast = [
  // Hold all the bony landmarks and the pose constant in the first row.
  sitter(a, 'I', 1.77, {}, hollow, {}, neutral),
  sitter(a, 'II', 1.77, {}, full, {}, neutral),
  sitter(a, 'III', 1.77, {}, power, {}, neutral),
  sitter(
    a,
    'IV',
    1.77,
    {},
    {
      ...power,
      ...full,
      muscle: 1.29,
      thigh: 0.066,
      flank: 0.87,
      seatDepth: 0.072,
      calf: 1.5,
      wrap: { width: 0.103, depth: 0.091, front: 0.099 },
      belly: { width: 0.089, height: 0.08, depth: 0.065, forward: 0.039, drop: 0.003 },
    },
    {},
    neutral,
  ),
  // Exaggeration. Use different frames and direct the same joints.
  sitter(
    b,
    'V',
    1.93,
    { shoulders: 0.294, ribs: 0.12, depth: 0.081, hips: 0.123, pelvis: 0.105 },
    { ...power, deltoid: 2.08, upperArm: 1.97, traps: 1.96, lat: 2.1, waist: 0.059, breast: 0.038 },
    { jaw: 1.15, hairStyle: 'knot' },
    {
      shift: false,
      turn: [-7, 22, 3],
      spread: 0.072,
      sink: 0.013,
      arms: [
        [
          [-0.76, -1, -0.19],
          [0.79, -1, 0.62],
        ],
        [
          [0.67, -1, -0.14],
          [-0.83, -1, 0.58],
        ],
      ],
    },
  ),
  sitter(
    a,
    'VI',
    1.86,
    { shoulders: 0.182, hips: 0.098, pelvis: 0.078, ribs: 0.077, depth: 0.066 },
    { ...hollow, waist: 0.045, quad: 0.72, calf: 0.72 },
    { jaw: 0.89, hairStyle: 'knot' },
    {
      shift: true,
      turn: [9, -35, -6],
      arms: [
        [
          [-0.36, -1, 0],
          [-0.71, -0.65, 0.44],
        ],
        [
          [0.1, -1, 0.21],
          [0.2, -1, 0.23],
        ],
      ],
    },
  ),
  sitter(
    b,
    'VII',
    1.57,
    { shoulders: 0.234, hips: 0.145, pelvis: 0.135, ribs: 0.11, depth: 0.078 },
    {
      ...full,
      waist: 0.11,
      muscle: 1.24,
      thigh: 0.08,
      calf: 1.39,
      breast: 0.061,
      wrap: { width: 0.149, depth: 0.116, front: 0.145 },
      belly: { width: 0.149, height: 0.103, depth: 0.091, forward: 0.061, drop: 0.022 },
    },
    { jaw: 1.05, hairStyle: 'crop' },
    { turn: [-6, -17, -5], shift: false, reach: 0.55, stride: -0.052, spread: 0.031, sink: 0.006 },
  ),
  sitter(
    a,
    'VIII',
    1.61,
    { shoulders: 0.32, hips: 0.13, pelvis: 0.12, ribs: 0.137, depth: 0.091 },
    {
      ...power,
      muscle: 1.53,
      upperArm: 2.29,
      deltoid: 2.4,
      lat: 2,
      traps: 2.55,
      glute: 1.45,
      quad: 1.55,
      waist: 0.107,
      abdomen: 0.078,
      calf: 1.54,
    },
    { jaw: 1.36, brow: 0.007 },
    { turn: [10, 13, 4], shift: false, reach: 0.46, spread: 0.086, sink: 0.025, stride: 0.044 },
  ),
]
