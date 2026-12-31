// The list of skin shapes as JSON for the CPU pictures: node scripts/sdf-body/shapes.mjs <out.json> [pose]
// Poses turn the joints in degrees (x: to the side, y: about the long axis, z: forward and up), only for a check of the bends. They are not solved by her muscles.
import { HANDS, POSES } from './poses.mjs'
import { writeFileSync } from 'node:fs'
import { ANA_BODY, BONE_INDEX, FINGERS, THUMB, carry, countNumbers, skinShapes } from '../../src/engine/characters/skin-shapes.js'
const J = ANA_BODY.joints, TREE = { pelvis: [null, 'pelvis'], chest: ['pelvis', 'waist'], upper: ['chest', 'shoulder'], fore: ['upper', 'elbow'], palm: ['fore', 'wrist'], thigh: ['pelvis', 'hip'], shin: ['thigh', 'knee'], foot: ['shin', 'ankle'] }
const mul = (A, B) => [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => A[4 * i] * B[j] + A[4 * i + 1] * B[4 + j] + A[4 * i + 2] * B[8 + j] + (j === 3 ? A[4 * i + 3] : 0)))
const about = ([ax, ay, az], p) => { const r = (d) => (d * Math.PI) / 180, [x, y, z] = [r(ax), r(ay), r(az)], c = Math.cos, s = Math.sin, at = (m, t) => [m[0], m[1], m[2], t[0], m[3], m[4], m[5], t[1], m[6], m[7], m[8], t[2]], o = [0, 0, 0]
  return [at([1, 0, 0, 0, 1, 0, 0, 0, 1], p), at([c(z), -s(z), 0, s(z), c(z), 0, 0, 0, 1], o), at([1, 0, 0, 0, c(x), -s(x), 0, s(x), c(x)], o), at([c(y), 0, s(y), 0, 1, 0, -s(y), 0, c(y)], o), at([1, 0, 0, 0, 1, 0, 0, 0, 1], p.map((v) => -v))].reduce(mul) }
/** Matrices of the finger bones in the rest frame of the body, right hand. hand: for each finger the side turn at the knuckle and the three bends, degrees. */
export function fingers(hand) {
  const out = {}, r = (d) => (d * Math.PI) / 180, move = (v) => [1, 0, 0, v[0], 0, 1, 0, v[1], 0, 0, 1, v[2]], turn = (R) => [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0], back = (R) => [0, 1, 2].flatMap((i) => [R[i], R[3 + i], R[6 + i], 0])
  for (const f of [...FINGERS, THUMB]) {
    const a = r(f.roll ?? 0), R = f.turn ?? [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], [side, ...bend] = hand[f.n]; let m = move([0, 0, 0]), at = f.at
    bend.forEach((b, j) => {
      const Q = j && f.turn2 ? f.turn2 : R, p = at.map((v, i) => (J.wrist[i] + v) / 1000), c = Math.cos(r(b)), s = Math.sin(r(b)), k = Math.cos(r(j ? 0 : side)), q = Math.sin(r(j ? 0 : side))
      m = [m, move(p), turn(Q), [k, -q, 0, 0, q, k, 0, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0], back(Q), move(p.map((v) => -v))].reduce(mul); out[f.n + (j + 1)] = m; at = at.map((v, i) => v - Q[3 * i + 1] * f.long[j])
    })
  }
  return out
}
export function matricesOf(pose) {
  const M = new Float64Array(12 * 110), done = {}
  const get = (b, side) => (done[b + side] ??= (() => { const [up, joint] = TREE[b], p = J[joint].map((v, i) => (i === 2 && side ? -v : v) / 1000), own = about((side && TREE[b][0] && b !== 'chest' ? pose[b + '/1'] : pose[b]) ?? [0, 0, 0], p); if (!up) own[7] -= (pose.drop ?? 0) / 1000; return up ? mul(get(up, side), own) : own })())
  for (const side of [0, 1]) {
    for (const b of Object.keys(TREE)) M.set(get(b, side), 12 * BONE_INDEX[b][side])
    // The bake has no active CMC rotation. MC V and its hypothenar
    // pad start in the palm frame. A zero row collapses both to (0,0,0).
    M.set(get('palm',side),12*BONE_INDEX.hypothenar[side])
    for (const [b, m] of Object.entries(fingers(HANDS[(side && pose['hand/1']) || pose.hand || 'relaxed']))) M.set(mul(get('palm', side), side ? m.map((v, i) => ([2, 6, 8, 9, 11].includes(i) ? -v : v)) : m), 12 * BONE_INDEX[b][side])
  }
  return M
}
const places = (M) => Object.fromEntries([['shoulder', 2], ['elbow', 3], ['hip', 10], ['knee', 11]].flatMap(([j, b]) => [0, 1].map((side) => { const m = M.slice(12 * [b, { 2: 8, 3: 9, 10: 13, 11: 14 }[b]][side]), p = J[j].map((v, i) => (i === 2 && side ? -v : v)); return [j + (side ? ' left' : ' right'), [0, 4, 8].map((r) => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3] * 1000)] })))
const s = skinShapes()
/** Everything that look.py needs for a pose. */
export function shapesIn(pose) { const M = matricesOf(pose), bone = (b) => Array.from(M.slice(12 * b, 12 * b + 12)); return { ...carry(s, M), head: bone(1), cuff: [11, 14, 3, 9].map(bone), places: places(M), cuffs: [J.ankle[1] + 18, J.wrist[1] + 8] } }
if (process.argv[1]?.endsWith('sdf-body/shapes.mjs')) { const name = process.argv[3] ?? 'rest'; writeFileSync(process.argv[2], JSON.stringify(shapesIn(POSES[name]))); console.log(name, s.trunk.length, s.limbs.map((l) => l.parts.length), countNumbers(s)) }
