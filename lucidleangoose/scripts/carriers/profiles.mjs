import { cast } from '../fields/cast.mjs'
import { recastProfiles } from '../fields/recast.mjs'
import { adults } from '../fields/greeting.mjs'

export const all = [...adults, ...recastProfiles, ...cast]
// Normalize pose only. The skin rest frame and clearance query must match.
export const posed = (p) => ({
  ...p,
  x: 0,
  raised: false,
  pose: {
    shift: false,
    turn: [0, 0, 0],
    shoulderY: [-0.02, -0.02],
    alignHands: true,
    arms: [
      [
        [-0.08, -1, 0],
        [0.03, 0, 1],
      ],
      [
        [0.08, -1, 0],
        [-0.03, 0, 1],
      ],
    ],
  },
})
