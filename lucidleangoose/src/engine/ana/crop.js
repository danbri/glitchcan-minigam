// The apples that hang in reach of Ana, for the task 'pick' (pick.js) and for the trees (worlds/orchard-trees.js: wishes). Each one is a case of the solver
// (rummage/src/d3/orchard.rs: number of the case and set) and the place that this case gives it, m. set: 0 usual height, 1 high, 2 low, 3 far, 4 strong stalk.
// Chosen by script among 80 cases of each set, for the most space between the apples and beside her arm, without a look at which ones she wins. She takes them in this order; the first one is one that she wins often. tests/ana-places.test.js
export const CROP = [
  { seed: 18, set: 0, at: [0.5578, 1.0606, 0.0033], r: 0.03599, stalk: 0.02075 },
  { seed: 38, set: 4, at: [0.4178, 1.4468, 0.0626], r: 0.03126, stalk: 0.0237 },
  { seed: 49, set: 1, at: [0.4677, 1.8605, 0.2406], r: 0.03321, stalk: 0.02137 },
  { seed: 64, set: 2, at: [0.5011, 0.6646, 0.0652], r: 0.03408, stalk: 0.0259 },
  { seed: 61, set: 3, at: [0.6862, 1.2695, 0.3228], r: 0.03412, stalk: 0.02215 },
  { seed: 32, set: 0, at: [0.4501, 1.0191, 0.3242], r: 0.03573, stalk: 0.02366 },
]
