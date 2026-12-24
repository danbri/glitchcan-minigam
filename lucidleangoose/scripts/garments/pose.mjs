// The matrices of the clothes mesh (bones, arm parts, elbows) and the skin shapes in some poses: node scripts/garments/pose.mjs <folder> <mesh.json> pose,pose
import { readFileSync, writeFileSync } from 'node:fs'
import { matricesOf, shapesIn } from '../sdf-body/shapes.mjs'
import { POSES } from '../sdf-body/poses.mjs'
import { beltBone } from '../../src/engine/ana/belt-bone.js'
import { ELBOWS, turn } from '../../docs/studies/rummage/twist.js'
const FROM = [0, 1, 2, 3, 45, 45, 45, 45, 8, 9, 10, 11, 12, 13, 14, 15, 1]
/** The matrices of the bones of the clothes mesh in a pose of poses.mjs. rest: the joints. */
export const bonesIn = (name, rest) => bonesOf(matricesOf(POSES[name]), rest)
/** The same from the matrices of matricesOf(). */
export function bonesOf(S, rest) {
  const M = new Float64Array(12 * (ELBOWS + 3)); FROM.forEach((f, b) => M.set(S.slice(12 * f, 12 * f + 12), 12 * b)); for (let b = 45; b < 110; b++) M.set(S.slice(12 * (b < 77 ? 45 : 77), 12 * (b < 77 ? 45 : 77) + 12), 12 * b)
  turn(M, (b) => { const m = M.slice(12 * b, 12 * b + 12); return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]] }, (b) => rest[b])
  beltBone(M); return M
}
if (process.argv[1]?.endsWith('garments/pose.mjs')) {
  const [, , out, mesh, list] = process.argv, { rest } = JSON.parse(readFileSync(mesh))
  for (const name of list.split(',')) writeFileSync(`${out}/pose-${name}.json`, JSON.stringify({ M: Array.from(bonesIn(name, rest)), shapes: shapesIn(POSES[name]) }))
}
