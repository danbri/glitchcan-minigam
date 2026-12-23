// Movements for the drape: the skin shapes and the bones of the clothes for each step from the start pose to a pose. node scripts/garments/outfit/ways.mjs <folder> <mesh.json> [name,name]
// Each movement goes in equal steps of the joint angles. The arms start away from the body ("start"), so that the cloth between arm and trunk falls into place when they come down. Used by drape.py.
import { readFileSync, writeFileSync } from 'node:fs'
import { matricesOf, shapesIn } from '../../sdf-body/shapes.mjs'
import { POSES } from '../../sdf-body/poses.mjs'
import { bonesOf } from '../pose.mjs'

const START = { upper: [-48, 0, 0], 'upper/1': [48, 0, 0] }, rest = {}
/** The same for the left side: side turn and twist change their sign. */
const both = (p) => ({ ...p, ...Object.fromEntries(Object.entries(p).map(([k, [x, y, z]]) => [k + '/1', [-x, -y, z]])) })
/** Pose, from which one, and how many steps. */
export const WAYS = {
  rest: [rest, START, 16],
  arms90: [both({ upper: [0, 0, 90] }), rest, 14], arms160: [both({ upper: [0, 0, 160] }), both({ upper: [0, 0, 90] }), 11],
  sides90: [both({ upper: [-90, 0, 0] }), rest, 14],
  elbows60: [both({ fore: [0, 0, 60] }), rest, 8], elbows120: [both({ fore: [0, 0, 120] }), both({ fore: [0, 0, 60] }), 8],
  bend45: [{ chest: [0, 0, -45] }, rest, 8],
  hip90: [{ thigh: [0, 0, 90], 'thigh/1': [0, 0, 90] }, rest, 12],
  knee90: [{ shin: [0, 0, -90], 'shin/1': [0, 0, -90] }, rest, 12],
  squat: [{ chest: [0, 0, -25], thigh: [-10, 0, 110], shin: [0, 0, -130], foot: [0, 0, 24], 'thigh/1': [10, 0, 110], 'shin/1': [0, 0, -130], 'foot/1': [0, 0, 24], upper: [0, 0, 60], 'upper/1': [0, 0, 60] }, rest, 18],
}
const mix = (a, b, t) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, !Array.isArray(a[k] ?? b[k]) ? (b[k] ?? a[k]) : [0, 1, 2].map((i) => (a[k]?.[i] ?? 0) * (1 - t) + (b[k]?.[i] ?? 0) * t)]))
if (process.argv[1]?.endsWith('outfit/ways.mjs')) {
  const [, , out, mesh, list] = process.argv, joints = JSON.parse(readFileSync(mesh)).rest
  for (const name of list ? list.split(',') : Object.keys(WAYS)) {
    const one = name.match(/^pose-(.*)/)?.[1], [to, from, steps] = one ? [POSES[one], POSES[one], 0] : WAYS[name] ?? [POSES[name], rest, 14] // pose-reach: only the end, for check.py
    for (let i = 0; i <= steps; i++) { const pose = mix(from, to, steps ? i / steps : 1); writeFileSync(`${out}/way-${name}-${i}.json`, JSON.stringify({ M: Array.from(bonesOf(matricesOf(pose), joints)), shapes: shapesIn(pose) })) }
    console.log(name, steps)
  }
}
