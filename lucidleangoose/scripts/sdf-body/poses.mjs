// Test poses of the body: angles in degrees about x, z and y for each bone (/1: left), drop: the pelvis lower, mm. Used by shapes.mjs and cage.mjs.
// Side turn x: minus is outward on the right, plus is outward on the left.
export const POSES = {
  rest: {},
  reach: { hand: 'open', chest: [0, -8, -4], upper: [0, 0, 95], fore: [0, 0, 20], 'upper/1': [-14, 0, 6], 'fore/1': [0, 0, 25], thigh: [0, 0, 8], 'thigh/1': [0, 0, -10], 'shin/1': [0, 0, -8], 'foot/1': [0, 0, 6] },
  step: { chest: [0, 6, -4], thigh: [0, 0, 32], shin: [0, 0, -40], foot: [0, 0, 4], 'thigh/1': [0, 0, -14], 'shin/1': [0, 0, -14], upper: [6, 0, -18], fore: [0, 0, 18], 'upper/1': [-6, 0, 22], 'fore/1': [0, 0, 30] },
  bend: { chest: [0, 0, -45], upper: [0, 0, 40], 'upper/1': [0, 0, 40] },
  side: { hand: 'straight', 'upper/1': [90, 0, 0], 'fore/1': [0, 0, 10] },
  arm: { upper: [0, 0, 0], 'upper/1': [150, 0, 0], 'fore/1': [0, 0, 20] },
  knee: { hand: 'fist', thigh: [0, 0, 90], shin: [0, 0, -90], fore: [0, 0, 90] },
  // Weight on her right leg: pelvis and shoulders tilt against each other, the left knee is soft, the arms hang near the body.
  stand: { drop: 7, pelvis: [-4, 2, 0], chest: [6.5, -3, 1], thigh: [7, -4, 1], shin: [-1.5, 0, -2], foot: [-1.5, -4, 1], 'thigh/1': [6, 8, 12.6], 'shin/1': [-1, 0, -22], 'foot/1': [-1.6, 6, 9.9], upper: [1.5, -8, -3], fore: [-1, 0, 14], palm: [-3, -14, 3], 'upper/1': [-9, 8, 2], 'fore/1': [1, 0, 19], 'palm/1': [2, 12, 3] },
  sit: { chest: [0, 0, 2], thigh: [-3, 0, 84], shin: [0, 0, -84], 'thigh/1': [3, 0, 84], 'shin/1': [0, 0, -84], upper: [4, 0, 34], fore: [0, 0, 52], 'upper/1': [-4, 0, 34], 'fore/1': [0, 0, 52] },
  twist: { hand: 'fist', chest: [0, 28, 0], upper: [10, 0, 30], fore: [0, 0, 60], 'upper/1': [-8, 0, -25], 'fore/1': [0, 0, 30], thigh: [0, 8, 6], 'thigh/1': [0, 8, -8] },
  crouch: { drop: 180, chest: [0, 0, -20], thigh: [-10, 0, 70], shin: [0, 0, -95], foot: [0, 0, 25], 'thigh/1': [10, 0, 70], 'shin/1': [0, 0, -95], 'foot/1': [0, 0, 25], upper: [0, 0, 60], fore: [0, 0, 40], 'upper/1': [0, 0, 60], 'fore/1': [0, 0, 40] },
  // Heels near the buttocks: the deepest bend of hip and knee, for skin against skin.
  squat: { drop: 560, chest: [0, 0, -32], thigh: [-16, 0, 118], shin: [0, 0, -142], foot: [0, 0, 24], 'thigh/1': [16, 0, 118], 'shin/1': [0, 0, -142], 'foot/1': [0, 0, 24], upper: [-24, 0, 70], fore: [0, 0, 10], 'upper/1': [24, 0, 70], 'fore/1': [0, 0, 10] },
  lunge: { drop: 90, chest: [0, 0, 8], thigh: [0, 0, 60], shin: [0, 0, -70], foot: [0, 0, 10], 'thigh/1': [-6, 0, -20], 'shin/1': [0, 0, -20], 'foot/1': [0, 0, 20], upper: [-40, 0, 0], 'upper/1': [40, 0, 0] },
  overhead: { hand: 'open', chest: [0, 0, 6], upper: [0, 0, 160], fore: [0, 0, 20], 'upper/1': [0, 0, 120], 'fore/1': [0, 0, 60] },
}
/** Hands: side turn at the knuckle, then the bends of the three joints, degrees. Set by eye. */
export const HANDS = {
  straight: { index: [0, 0, 0, 0], middle: [0, 0, 0, 0], ring: [0, 0, 0, 0], little: [0, 0, 0, 0], thumb: [0, 0, 0, 0] },
  relaxed: { index: [3, 20, 26, 12], middle: [0, 25, 30, 14], ring: [-4, 29, 32, 15], little: [-10, 32, 32, 16], thumb: [-14, 6, 12, 16] },
  open: { index: [9, 0, 4, 2], middle: [1, 0, 4, 2], ring: [-7, 2, 4, 2], little: [-17, 4, 5, 2], thumb: [6, -4, 2, 0] },
  fist: { index: [0, 80, 102, 62], middle: [0, 84, 102, 62], ring: [-1, 86, 102, 60], little: [-3, 86, 98, 58], thumb: [23, 8, 33, 75] },
}
