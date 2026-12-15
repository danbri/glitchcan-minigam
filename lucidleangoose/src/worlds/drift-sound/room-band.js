// Drift City's players on the stands of two rooms, in the room's own axes (x forward from the door, z to the right,
// y up from the floor): [x, y, z, facing (0 = toward the far end, pi/2 = to the right), hue, pose (propPerson: 0
// stand, 2 sit, 4 drums)]. Kinds 3 the Lantern Cellar, 4 the Warmhouse club. One list: venue.js (Drift's sound, by
// scripts/drift-sound.mjs and expedition.mjs) and titan-props.js (the players drawn in #titancity) both read it.
export const ROOM_BAND = Object.freeze({
  3: [[12.4, 0.3, 0.15, 1.57, 0.62, 4], [12.75, 0.3, -1.05, 3.14, 0.08, 0], [11.65, 0.3, -0.2, 3.14, 0.35, 0]],
  4: [[24.6, 0.7, 1.75, 1.57, 0.7, 4], [23.75, 0.7, 1.15, 3.14, 0.15, 0], [24.05, 0.7, -2.8, 0.0, 0.9, 2]],
})
