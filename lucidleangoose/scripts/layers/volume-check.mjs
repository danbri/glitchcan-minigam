// The tissue volume in test poses against plain skinning: node scripts/layers/volume-check.mjs <volume.bin> <rest.json> [rounds] [sub] [folder]
// folder: the last picture of each pose is written there for volume-look.py. Each pose: 1 s from rest, 1 s still, 60 pictures for each second. Turned tetrahedra must be 0 in all of them. Record: docs/people-body/body-sdf.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { createTissue } from '../../src/engine/characters/tissue.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , path, joints, rounds = 6, sub = 1, folder] = process.argv, file = await read(path), bones = await read(new URL('ana-body-bones.bin', root)), pose = poser(bones.rest, restOf(joints)), body = await createTissue({ file, wasm: readFileSync(new URL('tissue.wasm', root)), matrices: COUNT })
const f = (v, n = 3) => v.toFixed(n)
if (folder) writeFileSync(folder + '/index.json', JSON.stringify({ nodes: body.nodes, matrices: COUNT, index: body.index, rest: restOf(joints) }))
console.log('nodes', body.nodes, 'tetrahedra', body.tets, 'rounds', rounds, 'sub', sub)
for (const [name, p] of Object.entries(POSES)) {
  body.reset(); const worst = { least: 9, turned: 0, off: 0 }; let time = 0, last
  for (let i = 1; i <= 120; i++) { const u = Math.min(1, i / 60), M = pose(p, u * u * (3 - 2 * u)), t = performance.now(); body.step(1 / 60, M, null, { sub: +sub, rounds: +rounds }); time += performance.now() - t; last = body.check(); worst.least = Math.min(worst.least, last.least); worst.turned = Math.max(worst.turned, last.turned); worst.off = Math.max(worst.off, last.off) }
  if (folder) writeFileSync(`${folder}/${name.replace(/[^a-z0-9]+/g, '-')}.f32`, Buffer.concat([body.places(), body.plain(), pose(p)].map((v) => Buffer.from(v.slice().buffer))))
  console.log(name.padEnd(22), 'volume', f(last.volume), 'turned', f(100 * worst.turned, 2), '% least', f(worst.least), 'bone node off, mm', f(1000 * worst.off, 1), 'at the end', f(1000 * last.off, 1), '| skinning: volume', f(last.plain.volume), 'turned', f(100 * last.plain.turned, 2), '% least', f(last.plain.least), '|', f(time / 120, 1), 'ms', 'refused', last.refused)
}
