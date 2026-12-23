// Quiet shapes of the tissue in many poses, for quiet-fit.py: node scripts/layers/quiet-sample.mjs <volume.bin> <poses.json> <out folder> [poses] [first number]
// Quiet: no muscle works, the body stands still. Written: turns of the joints, and how far each node of the skin is from where the bones alone put it, in the frame of its main bone. Record: docs/people-body/body-sdf.md, "The quiet shape".
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { createTissue, TISSUE } from '../../src/engine/characters/tissue.js'
import { JOINTS, turnsOf } from '../../src/engine/characters/tissue-pose.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../', import.meta.url), bytes = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, [volume, poses, out, count = '400', seed = '1'] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const file = await readHeadSdf(bytes(volume)), bones = await readHeadSdf(bytes(new URL('public/characters/ana-body-bones.bin', root))), pose = poser(bones.rest, restOf(poses)), a = file.a
const body = await createTissue({ file, wasm: readFileSync(new URL('public/characters/tissue.wasm', root)), matrices: COUNT, tissue: { ...TISSUE, wobble: { ...TISSUE.wobble, hz: 0 } } }), on = [...new Set(a.skin)].sort((p, q) => p - q), main = on.map((i) => { let k = 0; for (let j = 1; j < 4; j++) if (a.share[4 * i + j] > a.share[4 * i + k]) k = j; return body.index[a.bone[4 * i + k]] })
let s = +seed * 7919; const random = () => { s = (s * 48271) % 2147483647; return s / 2147483647 }, from = (lo, hi) => lo + (hi - lo) * random()
/** Turns in degrees as in POSES; for the right side out is minus x at the arm and at the thigh. */
const any = () => { const p = {}, often = (n, f) => { if (random() < 0.65) p[n] = f() }; often('chest', () => [from(-20, 20), from(-35, 35), from(-50, 15)]); for (const [side, o] of [['', -1], ['/1', 1]]) { often('upper' + side, () => [o * from(-10, 150), from(-30, 30), from(-40, 110)]); often('fore' + side, () => [0, 0, from(0, 135)]); often('thigh' + side, () => [o * from(-10, 35), from(-20, 20), from(-20, 110)]); often('shin' + side, () => [0, 0, from(-135, 0)]); often('foot' + side, () => [0, 0, from(-30, 25)]) } return p }
const list = [...Object.values(POSES), ...Array.from({ length: +count }, any)], turns = new Float32Array(3 * JOINTS.length * list.length), shift = new Float32Array(3 * on.length * list.length), start = Date.now()
list.forEach((p, n) => {
  let M; body.reset(); for (let i = 1; i <= 45; i++) body.step(1 / 60, (M = pose(p, Math.min(1, i / 30))), null, { rounds: 4 })
  turnsOf(M, turns.subarray(3 * JOINTS.length * n)); const x = body.places(), b = body.plain()
  on.forEach((i, k) => { const m = 12 * main[k], d = [0, 1, 2].map((c) => x[3 * i + c] - b[3 * i + c]); for (let c = 0; c < 3; c++) shift[3 * (on.length * n + k) + c] = M[m + c] * d[0] + M[m + 4 + c] * d[1] + M[m + 8 + c] * d[2] })
  if (n % 50 === 0) console.log(n, 'of', list.length, Math.round((Date.now() - start) / 1000), 's')
})
const put = (n, d) => writeFileSync(`${out}/${n}`, Buffer.from(d.buffer, d.byteOffset, d.byteLength)); put('turns.f32', turns); put('shift.f32', shift); put('rest.f32', Float32Array.from(on.flatMap((i) => [...a.node.subarray(3 * i, 3 * i + 3)]))); writeFileSync(out + '/info.json', JSON.stringify({ poses: list.length, nodes: on.length, joints: JOINTS.length, on, main, tests: Object.keys(POSES) })); console.log('done')
