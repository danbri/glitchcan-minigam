// Processor time of one step (1/60 s) of the tissue volume: node scripts/layers/volume-time.mjs <volume.bin> <rest.json>
// It is the time on a processor, not the time on the clock, so that other programs on the machine count less. Record: docs/people-body/body-sdf.md, "The tissue volume".
import { readFileSync } from 'node:fs'
import { cpus, loadavg } from 'node:os'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { createTissue } from '../../src/engine/characters/tissue.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , path, joints] = process.argv, file = await read(path), bones = await read(new URL('ana-body-bones.bin', root)), pose = poser(bones.rest, restOf(joints)), body = await createTissue({ file, wasm: readFileSync(new URL('tissue.wasm', root)), matrices: COUNT }), work = new Float32Array(2 * body.groups.length).fill(0.3)
console.log(cpus()[0].model, '| load', loadavg()[0].toFixed(1), '|', body.tets, 'tetrahedra')
const all = Array.from({ length: 90 }, (_, i) => pose(POSES['knees pressed together'], 0.5 - 0.5 * Math.cos(i * Math.PI / 45)).slice())
for (const rounds of [1, 2, 3, 6]) {
  body.reset(); for (const M of all) body.step(1 / 60, M, work, { rounds }) // the compiler gets ready
  const t = process.cpuUsage(), c = performance.now(); for (const M of all) body.step(1 / 60, M, work, { rounds })
  const u = process.cpuUsage(t); console.log(rounds, 'rounds:', ((u.user + u.system) / 1000 / all.length).toFixed(1), 'ms on the processor,', ((performance.now() - c) / all.length).toFixed(1), 'ms on the clock')
}
