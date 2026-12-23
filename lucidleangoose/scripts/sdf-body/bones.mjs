// Points of the bones (layers/body-fit.mjs), carried to the test poses by the rig of the app (layer-rig.js), as JSON for bones.py: node scripts/sdf-body/bones.mjs <folder>
// Writes <pose>.json (shapes) and <pose>-bones.json ({ name: [x, y, z, ...] mm }). No hands and no shoe foot: the suit has none of them.
import { writeFileSync } from 'node:fs'
import { bodies, list, solver } from '../layers/body-fit.mjs'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { boneIndex, carry as move, layerRig } from '../../src/engine/characters/layer-rig.js'
import { POSES } from './poses.mjs'
import { matricesOf, shapesIn } from './shapes.mjs'
const { rest } = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), rig = layerRig(rest, solver)
for (const [name, pose] of Object.entries(POSES)) {
  const M = Float32Array.from(matricesOf(pose)), out = {}
  for (let i = 0; i < 28; i++) M.copyWithin(12 * (17 + i), 12 * [2, 8, 3, 9][Math.floor(i / 7)], 12 * [2, 8, 3, 9][Math.floor(i / 7)] + 12) // twist bones: no twist in these poses
  M.copyWithin(12 * 16, 12, 24) // the head goes with the chest in these poses
  const all = rig(M)
  for (const b of bodies) if (!/^(palm|finger|shod)/.test(b.name)) for (const left of b.pair ? [0, 1] : [0]) { const at = boneIndex(b.name, left); (out[b.name + (b.kind === 'bone' ? '' : ' ' + b.kind) + (left ? '/1' : '')] ??= []).push(...b.parts.flatMap(list).flatMap((p) => move(all, at, left ? [p[0], p[1], -p[2]] : p).map((v) => +(1000 * v).toFixed(2)))) }
  writeFileSync(process.argv[2] + '/' + name + '-bones.json', JSON.stringify(out)); writeFileSync(process.argv[2] + '/' + name + '.json', JSON.stringify(shapesIn(pose)))
}
