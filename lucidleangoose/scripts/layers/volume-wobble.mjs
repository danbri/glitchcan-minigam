// The swing of the skin after a stop from a movement down: node scripts/layers/volume-wobble.mjs [m/s before the stop] [pictures per second] [JSON for TISSUE.swing] [deeper: 1 = the body of the file]
// For each region: the longest way, swings per second and damping as a share of the critical one (from the first two turning points), and when a tenth is left. Published values: docs/people-body/body-sdf.md, "The swing of the soft body".
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { TISSUE, createTissue } from '../../src/engine/characters/tissue.js'
import { LOOSE } from '../../src/engine/ana/soft-parts.js'
import { poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(new URL(f, root)); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , speed = 1, rate = 60, more = '{}', deeper = 1] = process.argv, file = await read('ana-tissue.bin'), bones = await read('ana-body-bones.bin'), M0 = poser(bones.rest, restOf(new URL('ana-rest.json', import.meta.url).pathname))({}).slice()
const body = await createTissue({ file, wasm: readFileSync(new URL('tissue.wasm', root)), matrices: COUNT, loose: LOOSE, tissue: { ...TISSUE, swing: { ...TISSUE.swing, ...JSON.parse(more) } } }); if (+deeper !== 1) body.deeper(new Float32Array(body.nodes).fill(+deeper))
const P = file.a.node, parts = { calf: ([x, y]) => y > .28 && y < .42 && x < -.04, shin: ([x, y]) => y > .28 && y < .42 && x > .02, 'thigh, front': ([x, y]) => y > .6 && y < .8 && x > .04, 'thigh, back': ([x, y]) => y > .6 && y < .8 && x < -.05, seat: ([x, y]) => y > .86 && y < .98 && x < -.09, belly: ([x, y]) => y > 1 && y < 1.1 && x > .09, breast: ([x, y, z]) => y > 1.2 && y < 1.3 && x > .11 && Math.abs(z) > .04, 'upper back': ([x, y]) => y > 1.25 && y < 1.38 && x < -.09, 'upper arm': ([, y, z]) => y > 1.16 && y < 1.3 && Math.abs(z) > .2, forearm: ([, y, z]) => y > .95 && y < 1.08 && Math.abs(z) > .22 }
const skin = [...new Set(file.a.skin)], dt = 1 / rate, pose = (d) => { const M = M0.slice(); for (let b = 0; b < COUNT; b++) M[12 * b + 7] -= d; return M }, trace = {}, sets = Object.entries(parts).map(([n, f]) => [n, skin.filter((i) => f([P[3 * i], P[3 * i + 1], P[3 * i + 2]]))])
let d = 0, spent = 0, count = 0; const go = (v, first = false) => { d += v * dt; const M = pose(d), t = performance.now(); body.follow(dt, M, first); spent += performance.now() - t; count++ }
go(0, true); for (let k = 0; k < 2 * rate; k++) go(+speed); for (const [n] of sets) trace[n] = []
for (let k = 0; k < 1.5 * rate; k++) { go(0); const w = body.way(); for (const [n, s] of sets) trace[n].push(-1000 * s.reduce((a, i) => a + w[3 * i + 1], 0) / s.length) }
const turns = (t) => { const o = []; for (let k = 1; k < t.length - 1 && o.length < 3; k++) if ((t[k] - t[k - 1]) * (t[k + 1] - t[k]) < 0) { const a = t[k - 1], b = t[k], c = t[k + 1], u = (a - c) / (2 * (a - 2 * b + c)); o.push([k + 1 + u, b - (a - c) * u / 4]) } return o }
for (const [n, s] of sets) { const t = trace[n], [a = [1, Math.max(...t)], b] = turns([0, ...t]).map(([k, v]) => [k - 1, v]), l = b && Math.log(Math.abs(a[1] / b[1])) / Math.PI, late = t.findLastIndex((v) => Math.abs(v) > a[1] / 10); console.log(n.padEnd(13), String(s.length).padStart(4), 'points', a[1].toFixed(1).padStart(6), 'mm at', (1000 * a[0] * dt).toFixed(0).padStart(4), 'ms;', b ? `${(0.5 / ((b[0] - a[0]) * dt)).toFixed(1).padStart(5)} Hz, damping ${(l / Math.hypot(1, l)).toFixed(2)}` : '   no swing back', '; a tenth after', (1000 * (late + 1) * dt).toFixed(0), 'ms') }
console.log('one step', (spent / count).toFixed(2), 'ms')
