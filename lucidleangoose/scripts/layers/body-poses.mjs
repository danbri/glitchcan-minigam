// Test poses of a body for the checks of the inside, and the matrices for them. Angles in degrees about x, y, z for each joint against the part before it (left: "/1").
import { readFileSync } from 'node:fs'
import { NM, layerRig } from '../../src/engine/characters/layer-rig.js'
import { turn as twist } from '../../docs/studies/rummage/twist.js'
export const POSES = {
  'arm to the side, 150': { 'upper/1': [150, 0, 0] },
  'deep knee bend': { chest: [0, 0, -25], thigh: [0, 0, 105], shin: [0, 0, -130], foot: [0, 0, 25], 'thigh/1': [0, 0, 105], 'shin/1': [0, 0, -130], 'foot/1': [0, 0, 25], upper: [0, 0, 70], 'upper/1': [0, 0, 70] },
  'deep knee bend, knees out': { chest: [0, 0, -25], thigh: [-10, 0, 105], shin: [0, 0, -130], foot: [0, 0, 25], 'thigh/1': [10, 0, 105], 'shin/1': [0, 0, -130], 'foot/1': [0, 0, 25], upper: [0, 0, 70], 'upper/1': [0, 0, 70] },
  'knees pressed together': { chest: [0, 0, -25], thigh: [8, 0, 105], shin: [0, 0, -130], foot: [0, 0, 25], 'thigh/1': [-8, 0, 105], 'shin/1': [0, 0, -130], 'foot/1': [0, 0, 25], upper: [0, 0, 70], 'upper/1': [0, 0, 70] }, // not possible for a person: the bones of the knees overlap; a hard test of the contact only
  'trunk bend': { chest: [0, 0, -45], upper: [0, 0, 40], 'upper/1': [0, 0, 40] },
  'trunk twist': { chest: [0, 35, 0], upper: [10, 0, 20], 'upper/1': [-10, 0, -20] },
  sitting: { thigh: [4, 0, 88], shin: [0, 0, -88], 'thigh/1': [-4, 0, 88], 'shin/1': [0, 0, -88], upper: [4, 0, 34], fore: [0, 0, 52], 'upper/1': [-4, 0, 34], 'fore/1': [0, 0, 52] },
}
// Link, link before it, name. Links 4 to 7 are the digits of the right hand.
const LINKS = [[0, -1, 'pelvis'], [1, 0, 'chest'], [2, 1, 'upper'], [3, 2, 'fore'], [4, 3], [5, 3], [6, 3], [7, 3], [8, 1, 'upper/1'], [9, 8, 'fore/1'], [10, 0, 'thigh'], [11, 10, 'shin'], [12, 11, 'foot'], [13, 0, 'thigh/1'], [14, 13, 'shin/1'], [15, 14, 'foot/1'], [16, 1, 'head']]
const mul = (a, b) => Array.from({ length: 9 }, (_, i) => a[3 * ((i / 3) | 0)] * b[i % 3] + a[3 * ((i / 3) | 0) + 1] * b[3 + (i % 3)] + a[3 * ((i / 3) | 0) + 2] * b[6 + (i % 3)]), turn = (a, v) => [0, 3, 6].map((r) => a[r] * v[0] + a[r + 1] * v[1] + a[r + 2] * v[2])
const about = (d) => { const [x, y, z] = d.map((v) => v * Math.PI / 180), c = Math.cos, s = Math.sin; return mul(mul([c(z), -s(z), 0, s(z), c(z), 0, 0, 0, 1], [1, 0, 0, 0, c(x), -s(x), 0, s(x), c(x)]), [c(y), 0, s(y), 0, 1, 0, -s(y), 0, c(y)]) }
/** rest: joints of the solver. info: `rest` of the bones file. Returns (pose, share 0 to 1) => matrices of layerRig. */
export function poser(info, rest) {
  const move = layerRig(info, rest)
  return (pose, share = 1) => {
    const at = [], M = new Float32Array(12 * NM), put = (b, i) => { const { R, x } = at[i], o = turn(R, rest[i]); for (let r = 0; r < 3; r++) M.set([R[3 * r], R[3 * r + 1], R[3 * r + 2], x[r] - o[r]], 12 * b + 4 * r) }
    for (const [i, up, name] of LINKS) { const own = about((pose[name] ?? [0, 0, 0]).map((v) => v * share)), p = up < 0 ? null : at[up], R = p ? mul(p.R, own) : own, x = p ? turn(p.R, rest[i].map((v, k) => v - rest[up][k])).map((v, k) => v + p.x[k]) : rest[i]; at[i] = { R, x }; put(i, i) }
    for (let b = LINKS.length; b < NM; b++) put(b, b === NM - 1 || (b >= 77 && b < 109) ? 9 : 3) // the hands stay in line with the forearms
    twist(M, (i) => at[i].R, (i) => rest[i])
    return move(M)
  }
}
export const restOf = (file) => JSON.parse(readFileSync(file)).rest
