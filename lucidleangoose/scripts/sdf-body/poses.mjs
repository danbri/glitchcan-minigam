// Test poses of the body: angles in degrees about x, z and y for each bone (/1: left), drop: the pelvis lower, mm. Used by shapes.mjs and cage.mjs.
export const POSES = {
  rest: {},
  reach: { chest: [0, -8, -4], upper: [0, 0, 95], fore: [0, 0, 20], 'upper/1': [-14, 0, 6], 'fore/1': [0, 0, 25], thigh: [0, 0, 8], 'thigh/1': [0, 0, -10], 'shin/1': [0, 0, -8], 'foot/1': [0, 0, 6] },
  step: { chest: [0, 6, -4], thigh: [0, 0, 32], shin: [0, 0, -40], foot: [0, 0, 4], 'thigh/1': [0, 0, -14], 'shin/1': [0, 0, -14], upper: [6, 0, -18], fore: [0, 0, 18], 'upper/1': [-6, 0, 22], 'fore/1': [0, 0, 30] },
  bend: { chest: [0, 0, -45], upper: [0, 0, 40], 'upper/1': [0, 0, 40] },
  side: { 'upper/1': [90, 0, 0], 'fore/1': [0, 0, 10] },
  arm: { upper: [0, 0, 0], 'upper/1': [150, 0, 0], 'fore/1': [0, 0, 20] },
  knee: { thigh: [0, 0, 90], shin: [0, 0, -90], fore: [0, 0, 90] },
  // Weight on her right leg: pelvis and shoulders tilt against each other, the left knee is soft, the arms hang near the body.
  stand: { drop: 7, pelvis: [-4, 2, 0], chest: [6.5, -3, 1], thigh: [7, -4, 1], shin: [-1.5, 0, -2], foot: [-1.5, -4, 1], 'thigh/1': [6, 8, 12.6], 'shin/1': [-1, 0, -22], 'foot/1': [-1.6, 6, 9.9], upper: [1.5, -8, -3], fore: [-1, 0, 14], palm: [-3, -14, 3], 'upper/1': [-9, 8, 2], 'fore/1': [1, 0, 19], 'palm/1': [2, 12, 3] },
  sit: { chest: [0, 0, 2], thigh: [4, 0, 84], shin: [0, 0, -84], 'thigh/1': [-4, 0, 84], 'shin/1': [0, 0, -84], upper: [4, 0, 34], fore: [0, 0, 52], 'upper/1': [-4, 0, 34], 'fore/1': [0, 0, 52] },
  twist: { chest: [0, 28, 0], upper: [10, 0, 30], fore: [0, 0, 60], 'upper/1': [-8, 0, -25], 'fore/1': [0, 0, 30], thigh: [0, 8, 6], 'thigh/1': [0, 8, -8] },
  crouch: { drop: 180, chest: [0, 0, -20], thigh: [8, 0, 70], shin: [0, 0, -95], foot: [0, 0, 25], 'thigh/1': [-8, 0, 70], 'shin/1': [0, 0, -95], 'foot/1': [0, 0, 25], upper: [0, 0, 60], fore: [0, 0, 40], 'upper/1': [0, 0, 60], 'fore/1': [0, 0, 40] },
  lunge: { drop: 90, chest: [0, 0, 8], thigh: [0, 0, 60], shin: [0, 0, -70], foot: [0, 0, 10], 'thigh/1': [-6, 0, -20], 'shin/1': [0, 0, -20], 'foot/1': [0, 0, 20], upper: [-40, 0, 0], 'upper/1': [40, 0, 0] },
  overhead: { chest: [0, 0, 6], upper: [0, 0, 160], fore: [0, 0, 20], 'upper/1': [0, 0, 120], 'fore/1': [0, 0, 60] },
}
