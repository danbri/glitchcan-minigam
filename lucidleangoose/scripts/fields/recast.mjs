import { greeting } from './greeting.mjs'
import { mat } from './kit.mjs'

const clay = mat('plain', [0.63, 0.39, 0.26])

// Two authored adults. The same poses apply to either profile at export.
export const recastProfiles = [
  {
    name: 'A',
    height: 1.66,
    x: 0,
    frame: { shoulders: 0.224, hips: 0.124, pelvis: 0.103, ribs: 0.098, depth: 0.076 },
    tissue: {
      muscle: 1.03,
      upperArm: 0.94,
      deltoid: 0.94,
      traps: 0.84,
      quad: 0.93,
      waist: 0.095,
      abdomen: 0.068,
      thigh: 0.054,
      seat: 0.058,
      breast: 0.026,
      calf: 0.96,
    },
    profile: { headScale: 1.14, jaw: 1.04, brow: 0.0047, nose: 0.011, hairStyle: 'crop', clay },
    turn: [1, 13, -2],
  },
  {
    name: 'B',
    height: 1.79,
    x: 0,
    frame: { shoulders: 0.209, hips: 0.111, pelvis: 0.091, ribs: 0.088, depth: 0.072 },
    tissue: {
      muscle: 1.06,
      upperArm: 1.14,
      deltoid: 1.02,
      traps: 0.98,
      quad: 1.12,
      waist: 0.07,
      abdomen: 0.06,
      thigh: 0.044,
      seat: 0.046,
      breast: 0.006,
      calf: 1.19,
    },
    profile: { headScale: 1.08, jaw: 0.96, brow: 0.0039, nose: 0.01, hairStyle: 'knot', clay },
    turn: [2, -15, 1],
  },
]

const restLeft = [0.16, -1, 0.03]
const restRight = [-0.16, -1, 0.03]
const restForearm = [0, -1, 0.15]
const liftRight = [
  [-0.73, -0.63, 0.04],
  [-0.34, 0.94, 0.18],
]

export function recastSitter(sitter, raised) {
  return {
    ...sitter,
    raised,
    pose: {
      shift: false,
      sink: -0.003,
      turn: sitter.turn,
      shoulderY: [-0.006, -0.006],
      alignHands: true,
      arms: [raised ? liftRight : [restRight, restForearm], [restLeft, restForearm]],
    },
  }
}

export function recastMoment(lead) {
  return recastProfiles.map((sitter) => recastSitter(sitter, sitter.name === lead))
}

export function recastField(sitter) {
  return greeting('surface', [sitter])
}
