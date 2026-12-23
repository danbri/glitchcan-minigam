// Muscles and movement of the tissue volume: node scripts/layers/volume-move.mjs <volume.bin> <rest.json> [poses.json of a recorded movement]
// 1. Length of the fibres and width of each muscle in the test poses, at rest and at work. 2. A quick stop: how far the soft parts run on, and when they are still. 3. A recorded movement of the solver.
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT, layerRig } from '../../src/engine/characters/layer-rig.js'
import { createTissue } from '../../src/engine/characters/tissue.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , path, joints, moves] = process.argv, file = await read(path), bones = await read(new URL('ana-body-bones.bin', root)), pose = poser(bones.rest, restOf(joints)), body = await createTissue({ file, wasm: readFileSync(new URL('tissue.wasm', root)), matrices: COUNT }), { tet, group, made, fibre, node } = file.a
const edges = (x, t) => [1, 2, 3].map((k) => [0, 1, 2].map((c) => x[3 * tet[4 * t + k] + c] - x[3 * tet[4 * t] + c])), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cells = []; for (let t = 0; t < group.length; t++) if (group[t] < 255 && made[2 * t + 1] > 100) { const e = edges(node, t), d = dot(e[0], cross(e[1], e[2])), l = Math.hypot(...fibre.slice(3 * t, 3 * t + 3)) || 1, w = Array.from(fibre.slice(3 * t, 3 * t + 3), (v) => v / l); cells.push({ t, g: group[t], v: d, c: [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])].map((r) => dot(r, w) / d) }) }
/** For each muscle: length of the fibres and volume against rest (weighted by volume). */
function muscles(x) { const o = body.groups.flatMap(() => [0, 0].map(() => ({ l: 0, v: 0, w: 0 }))); for (const c of cells) { const e = edges(x, c.t), u = [0, 1, 2].map((k) => e[0][k] * c.c[0] + e[1][k] * c.c[1] + e[2][k] * c.c[2]), q = o[c.g]; q.l += c.v * Math.hypot(...u); q.v += dot(e[0], cross(e[1], e[2])); q.w += c.v } return o.map((q) => (q.w ? { long: q.l / q.w, volume: q.v / q.w, wide: Math.sqrt(q.v / q.l) } : null)) }
const step = body.step, R = { rounds: +(process.env.ROUNDS ?? 6) }; body.step = (t, M, w) => step(t, M, w, R)
const go = (p, work = null, n = 90) => { body.reset(); for (let i = 1; i <= n; i++) { const u = Math.min(1, i / 60); body.step(1 / 60, pose(p, u * u * (3 - 2 * u)), work?.map((v) => v * u) ?? new Float32Array(2 * body.groups.length)) } return muscles(body.places()) }
const f = (v) => v.toFixed(2)
for (const name of ['deep knee bend', 'arm to the side, 150', 'trunk bend']) { const m = go(POSES[name]); console.log(name + ', left side: length of fibres, width, volume against rest'); console.log('  ' + body.groups.map((g, i) => [g, m[2 * i + 1]]).filter(([g, q]) => q && !g.startsWith('sinew') && Math.abs(q.long - 1) > 0.04).map(([g, q]) => `${g} ${f(q.long)} ${f(q.wide)} ${f(q.volume)}`).join(' | ')) }
const curl = { 'fore/1': [0, 0, 100] }, i = body.groups.indexOf('upper arm front'), on = new Float32Array(2 * body.groups.length); on[2 * i + 1] = 1
for (const [n, w] of [['no work', null], ['full work', on]]) { const m = go(curl, w)[2 * i + 1]; console.log('elbow at 100 degrees,', n, ': upper arm front, length', f(m.long), 'width', f(m.wide), 'volume', f(m.volume)) }
const allOn = new Float32Array(2 * body.groups.length).fill(1); go(POSES['deep knee bend'], allOn); console.log('deep knee bend, all muscles at full work:', JSON.stringify(body.check()))
// A stop: the whole body goes down 1 m/s and stops in one picture. Distance from the resting shape after it.
const M0 = pose({}).slice(), down = (d) => { const M = M0.slice(); for (let b = 0; b < COUNT; b++) M[12 * b + 7] -= d; return M }
body.step(1 / 60, M0, new Float32Array(2 * body.groups.length)); body.reset(); let d = 0; for (let k = 0; k < 90; k++) body.step(1 / 60, down((d = Math.min(0.5, d + 1 / 60)))); for (let k = 0; k < 60; k++) body.step(1 / 60, down(d)); const still = body.places().slice(); d = 0; body.reset(); const track = []
for (let k = 0; k < 90; k++) { d = Math.min(0.5, d + 1 / 60); body.step(1 / 60, down(d)); if (d === 0.5) { const x = body.places(), a = []; for (let n = 0; n < body.nodes; n++) if (file.a.firm[n] === 0) a.push(Math.abs(x[3 * n + 1] - still[3 * n + 1])); a.sort((p, q) => p - q); track.push([a[a.length >> 1], a[Math.floor(a.length * 0.99)]]) } }
console.log('stop from 1 m/s, mm away from the resting shape (half of the free nodes stay below; 99 % stay below), each 1/60 s:', track.slice(0, 16).map((q) => q.map((v) => (1000 * v).toFixed(1)).join('/')).join(' '))
if (moves) { const { rest, poses } = JSON.parse(readFileSync(moves)), move = layerRig(bones.rest, rest); body.reset(); let last = null; const s = { least: 9, turned: 0, low: 9, high: 0, off: 0 }, first = move(Float32Array.from(poses[0])).slice()
  body.start(first); console.log('start in the first picture:', JSON.stringify(body.check()))
  for (const p of poses) { const M = move(Float32Array.from(p)).slice(); last ??= M; for (let k = 1; k <= 4; k++) { body.step(1 / 60, last.map((v, j) => v + (M[j] - v) * (k / 4))); const c = body.check(); s.least = Math.min(s.least, c.least); s.turned = Math.max(s.turned, c.turned); s.low = Math.min(s.low, c.volume); s.high = Math.max(s.high, c.volume); s.refused = c.refused } last = M }
  console.log('recorded movement,', poses.length, 'pictures:', JSON.stringify(s)) }
