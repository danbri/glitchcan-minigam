// Four more adult studies on a common scale. Start from the same two
// rigs, and specify each frame, tissue distribution and stance separately.
import { adults } from './greeting.mjs'

export function sitter(base, name, height, frame, tissue, profile, pose) {
  return {
    ...base,
    name,
    height,
    x: 0,
    raised: false,
    frame: { ...base.frame, ...frame },
    tissue: { ...base.tissue, ...tissue },
    profile: { ...base.profile, ...profile },
    pose: { ...base.pose, ...pose },
  }
}

const [first, second] = adults
export const sitters = [
  sitter(
    second,
    'A',
    1.55,
    { shoulders: 0.212, hips: 0.125, pelvis: 0.113, ribs: 0.092, depth: 0.076 },
    { muscle: 1.04, waist: 0.098, abdomen: 0.085, thigh: 0.056, seat: 0.056, breast: 0.041, calf: 1.17 },
    { jaw: 1.02, brow: 0.003, nose: 0.008, hairStyle: 'crop' },
    { turn: [1, 18, -4], reach: 0.3 },
  ),
  sitter(
    first,
    'B',
    1.64,
    { shoulders: 0.233, hips: 0.11, ribs: 0.1, depth: 0.074 },
    { muscle: 1.17, waist: 0.074, abdomen: 0.064, thigh: 0.047, seat: 0.047, calf: 1.15 },
    { jaw: 1.09, brow: 0.0042, nose: 0.012 },
    { shift: true, turn: [8, -23, 3], reach: 0.21 },
  ),
  sitter(
    first,
    'C',
    1.79,
    { shoulders: 0.202, hips: 0.102, ribs: 0.086, pelvis: 0.081, depth: 0.067 },
    { muscle: 0.865, waist: 0.062, abdomen: 0.051, thigh: 0.038, seat: 0.04, calf: 0.89 },
    { jaw: 0.94, brow: 0.005, nose: 0.009, hairStyle: 'knot' },
    { shift: false, turn: [3, 25, 5], reach: 0.15 },
  ),
  sitter(
    second,
    'D',
    1.91,
    { shoulders: 0.21, hips: 0.115, ribs: 0.084, pelvis: 0.096, depth: 0.067 },
    { muscle: 0.93, waist: 0.07, abdomen: 0.054, thigh: 0.045, seat: 0.044, breast: 0.021, calf: 0.99 },
    { jaw: 0.91, brow: 0.0042, nose: 0.011 },
    { shift: true, turn: [4, -14, 5], reach: 0.18 },
  ),
]
