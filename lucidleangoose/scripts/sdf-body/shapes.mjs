// The list of skin shapes as JSON for the CPU pictures: node scripts/sdf-body/shapes.mjs <out.json> [pose]
// Poses turn the joints in degrees (x: to the side, y: about the long axis, z: forward and up), only for a check of the bends. They are not solved by her muscles.
import { writeFileSync } from 'node:fs'
import { ANA_BODY, BONE_INDEX, carry, countNumbers, skinShapes } from '../../src/engine/characters/skin-shapes.js'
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
}
const J = ANA_BODY.joints, TREE = { pelvis: [null, 'pelvis'], chest: ['pelvis', 'waist'], upper: ['chest', 'shoulder'], fore: ['upper', 'elbow'], palm: ['fore', 'wrist'], thigh: ['pelvis', 'hip'], shin: ['thigh', 'knee'], foot: ['shin', 'ankle'] }
const mul = (A, B) => [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => A[4 * i] * B[j] + A[4 * i + 1] * B[4 + j] + A[4 * i + 2] * B[8 + j] + (j === 3 ? A[4 * i + 3] : 0)))
const about = ([ax, ay, az], p) => { const r = (d) => (d * Math.PI) / 180, [x, y, z] = [r(ax), r(ay), r(az)], c = Math.cos, s = Math.sin, at = (m, t) => [m[0], m[1], m[2], t[0], m[3], m[4], m[5], t[1], m[6], m[7], m[8], t[2]], o = [0, 0, 0]
  return [at([1, 0, 0, 0, 1, 0, 0, 0, 1], p), at([c(z), -s(z), 0, s(z), c(z), 0, 0, 0, 1], o), at([1, 0, 0, 0, c(x), -s(x), 0, s(x), c(x)], o), at([c(y), 0, s(y), 0, 1, 0, -s(y), 0, c(y)], o), at([1, 0, 0, 0, 1, 0, 0, 0, 1], p.map((v) => -v))].reduce(mul) }
export function matricesOf(pose) {
  const M = new Float64Array(12 * 110), done = {}
  const get = (b, side) => (done[b + side] ??= (() => { const [up, joint] = TREE[b], p = J[joint].map((v, i) => (i === 2 && side ? -v : v) / 1000), own = about((side && TREE[b][0] && b !== 'chest' ? pose[b + '/1'] : pose[b]) ?? [0, 0, 0], p); if (!up) own[7] -= (pose.drop ?? 0) / 1000; return up ? mul(get(up, side), own) : own })())
  for (const [b, at] of Object.entries(BONE_INDEX)) for (const side of [0, 1]) M.set(get(TREE[b] ? b : 'palm', side), 12 * at[side])
  return M
}
const places = (M) => Object.fromEntries([['shoulder', 2], ['elbow', 3], ['hip', 10], ['knee', 11]].flatMap(([j, b]) => [0, 1].map((side) => { const m = M.slice(12 * [b, { 2: 8, 3: 9, 10: 13, 11: 14 }[b]][side]), p = J[j].map((v, i) => (i === 2 && side ? -v : v)); return [j + (side ? ' left' : ' right'), [0, 4, 8].map((r) => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3] * 1000)] })))
const s = skinShapes(), name = process.argv[3] ?? 'rest', out = carry(s, matricesOf(POSES[name])), M = matricesOf(POSES[name]), bone = (b) => Array.from(M.slice(12 * b, 12 * b + 12))
if (process.argv[2]) { writeFileSync(process.argv[2], JSON.stringify({ ...out, head: bone(1), cuff: [11, 14, 3, 9].map(bone), places: places(M), cuffs: [J.ankle[1] + 18, J.wrist[1] + 8] })); console.log(name, s.trunk.length, s.limbs.map((l) => l.parts.length), countNumbers(s)) }
