// Wobble of the tissue volume after a stop from 1 m/s down: node scripts/layers/volume-wobble.mjs <volume.bin> <rest.json> [rounds] [sub-steps] [pictures per second] [Hz]
// For calf, thigh, seat, belly, upper arm: the largest run-on, its time, the swing back, and when only a tenth is left. Published values and result: docs/people-body/body-sdf.md, "The tissue volume".
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { TISSUE, createTissue } from '../../src/engine/characters/tissue.js'
import { poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , path, joints, rounds = 3, sub = 1, rate = 60, hz = TISSUE.wobble.hz] = process.argv, file = await read(path), bones = await read(new URL('ana-body-bones.bin', root)), M0 = poser(bones.rest, restOf(joints))({}).slice(), body = await createTissue({ file, wasm: readFileSync(new URL('tissue.wasm', root)), matrices: COUNT, tissue: { ...TISSUE, wobble: { ...TISSUE.wobble, hz: +hz } } })
const P = file.a.node, parts = { calf: ([x, y]) => y > .28 && y < .42 && x < -.03, thigh: ([, y]) => y > .60 && y < .80, seat: ([x, y]) => y > .86 && y < .98 && x < -.05, belly: ([x, y]) => y > 1.0 && y < 1.12 && x > .04, 'upper arm': ([, y, z]) => y > 1.16 && y < 1.3 && Math.abs(z) > .19 }
const free = [...Array(body.nodes).keys()].filter((i) => file.a.firm[i] === 0), sets = Object.entries(parts).map(([n, f]) => [n, free.filter((i) => f([P[3 * i], P[3 * i + 1], P[3 * i + 2]]))])
const down = (d) => { const M = M0.slice(); for (let b = 0; b < COUNT; b++) M[12 * b + 7] -= d; return M }, dt = 1 / rate, go = (d) => body.step(dt, down(d), null, { rounds: +rounds, sub: +sub }); let d = 0
body.reset(); for (let k = 0; k < 1.5 * rate; k++) go(d); const still = Float32Array.from(body.places())
for (let k = 0; k < 0.8 * rate; k++) go((d += dt)); const trace = sets.map(() => [])
for (let k = 0; k < 0.7 * rate; k++) { go(d); const x = body.places(); sets.forEach(([, s], q) => trace[q].push(1000 * s.reduce((v, i) => v + still[3 * i + 1] - x[3 * i + 1] - d, 0) / s.length)) }
sets.forEach(([n, s], q) => { const t = trace[q], end = t.at(-1), u = t.map((v) => v - end), k = u.indexOf(Math.max(...u)), after = u.slice(k), b = k + after.indexOf(Math.min(...after)), late = u.findLastIndex((v) => Math.abs(v) > u[k] / 10); console.log(n.padEnd(10), s.length, 'nodes: runs on', u[k].toFixed(1), 'mm at', (1000 * (k + 1) * dt).toFixed(0), 'ms, back', u[b].toFixed(1), 'mm at', (1000 * (b + 1) * dt).toFixed(0), 'ms, a tenth after', (1000 * (late + 1) * dt).toFixed(0), 'ms') })
