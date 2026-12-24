// How many strands of Ana's hair go through the collar of her shirt, and how far is the hair from it? Standing, and with the head turned, bent and tilted.
// nice node scripts/check-hair-collar.mjs [room in mm, more numbers]   0.5 minutes for a number. The rule: overCloth() of docs/studies/faces/hair-made.js. Lessons: skill faces, "Hair and collar".
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { rest, root, who } from './garments/figure-node.mjs'
import { add, cross, dot, hairModel } from './hair-model.mjs'
import { Field, Motion } from '../docs/studies/faces/hair.js'
import { overCloth } from '../docs/studies/faces/hair-made.js'
import { collarOf } from '../src/engine/ana/hair-collar.js'

const LINEN = new URL('public/characters/ana-orchard.bin', root)
/** Her shirts: { name: { a: arrays of the clothes, index: triangles, part: number of the shirt } }. The linen shirt only if its file is there. */
export async function shirts() {
  const { clothesMesh } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), mesh = await clothesMesh(who, await rest()), all = { navy: { a: mesh.userData, index: mesh.geometry.index.array, part: 2 } }
  if (existsSync(LINEN)) { const { open } = await import(new URL('src/engine/ana/outfit.js', root)), { PART } = await import(new URL('src/engine/ana/outfit-wgsl.js', root)), u = gunzipSync(readFileSync(LINEN)), a = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); all.linen = { a, index: a.index, part: PART.linen } }
  return all
}
/** Fields for a groom that has no stored cuts: with the navy shirt, so that the strands end at the collar (atCollar() of hair.js). */
export async function withCollar(fields) { const { a, part } = (await shirts()).navy; return { ...fields, cuts: null, cloth: new Field(fields.chest, overCloth(fields.chest, collarOf(a, part), 0)) } }
/** The triangles of a shirt near her neck, in cells of 15 mm. */
function wall({ a: { pos, part }, index }, shirt) {
  const h = 0.015, cells = new Map(), list = [], cell = (l, f) => { const lo = [0, 1, 2].map((k) => Math.floor(Math.min(...l.map((p) => p[k])) / h)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(...l.map((p) => p[k])) / h)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) f(x + ',' + y + ',' + z) }
  for (let t = 0; t < index.length; t += 3) { const q = [0, 1, 2].map((k) => index[t + k]); if (!q.every((i) => part[i] === shirt && pos[3 * i + 1] > 1.28 && pos[3 * i + 1] < 1.56)) continue; const T = q.map((i) => Array.from(pos.subarray(3 * i, 3 * i + 3))); cell(T, (k) => (cells.get(k) ?? cells.set(k, []).get(k)).push(list.length)); list.push(T) }
  const through = (p, q) => { const d = add(q, p, -1); let yes = false; cell([p, q], (key) => { for (const id of cells.get(key) ?? []) { if (yes) return; const [A, B, C] = list[id], e = add(B, A, -1), f = add(C, A, -1), n = cross(d, f), k = dot(e, n); if (Math.abs(k) < 1e-16) continue; const s = add(p, A, -1), u = dot(s, n) / k, r = cross(s, e), v = dot(d, r) / k, t = dot(f, r) / k; yes = u >= 0 && v >= 0 && u + v <= 1 && t >= 0 && t <= 1 } }); return yes }
  return { list, through }
}
const TURNS = { stand: ['y', 0], 'turn left': ['y', 35], 'turn right': ['y', -35], 'bend down': ['z', -20], 'look up': ['z', 15], tilt: ['x', 15] }, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** Share of the strands that go through the shirt (%) in each pose, and the distance from the collar to the hair when she stands (mm: middle, nine tenths). room: m; null: the field without the shirt. */
export async function collar(shirt, { room, poses = Object.keys(TURNS), every = 8, model } = {}) {
  const { g, strand } = (model ??= await hairModel()), w = wall(shirt, shirt.part), plain = g.chest.v, worn = room === null ? plain : overCloth(g.chest, collarOf(shirt.a, shirt.part), room), N = g.frame.m([0, 0, -1.5]), out = {}
  const turn = ([axis, deg], t) => { const c = Math.cos((deg * t) / 57.2958), s = Math.sin((deg * t) / 57.2958), m = { y: [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0], z: [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0], x: [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0] }[axis]; return [...m, ...[0, 1, 2].map((k) => N[k] - m[k] * N[0] - m[4 + k] * N[1] - m[8 + k] * N[2]), 1] }
  for (const name of poses) {
    const m = new Motion(g); g.chest.v = worn; let H; for (let k = 0; k < 150; k++) m.step(1 / 60, (H = turn(TURNS[name], Math.min(1, k / 40))), I); g.chest.v = plain
    const pose = { G: { ...g, rest: m.out }, lie: null }, near = []; let all = 0, bad = 0
    for (let n = 0; n < g.N; n += every, all++) { const end = (g.b[8 * n + 7] / 255) * g.clumps[16 * g.a[4 * n + 3] + 7]; let was = null, hit = false; for (let k = 0; k <= 16; k++) { const q = strand(pose, n, (k / 16) * end).p, p = [0, 1, 2].map((r) => H[r] * q[0] + H[4 + r] * q[1] + H[8 + r] * q[2] + H[12 + r]); if (p[1] < 1.56) { hit ||= !!was && w.through(was, p); near.push(p) } was = p } bad += hit }
    out[name] = (100 * bad) / all
    if (name === 'stand') { const l = []; for (const T of w.list) { const c = [0, 1, 2].map((k) => (T[0][k] + T[1][k] + T[2][k]) / 3); if (c[1] < 1.49 || Math.hypot(c[0] + 0.01, c[2]) > 0.1 || Math.abs(Math.atan2(c[2], c[0] + 0.01)) < 1.3) continue; let d = 1; for (const p of near) d = Math.min(d, (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2); l.push(1000 * Math.sqrt(d)) } l.sort((a, b) => a - b); out.gap = [l[l.length >> 1], l[Math.floor(0.9 * l.length)]] }
  }
  return out
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const model = await hairModel(), all = await shirts(), rooms = process.argv.slice(2).map((v) => v / 1000); let bad = 0
  for (const [name, shirt] of Object.entries(all)) for (const room of rooms.length ? rooms : [null, undefined]) { const { gap, ...share } = await collar(shirt, { room, model }), most = Math.max(...Object.values(share)); if (!rooms.length && room === undefined) bad += most >= 5; console.log(name.padEnd(6), (room === null ? 'without the shirt in the field' : 'room ' + (room === undefined ? 'of the app' : 1000 * room + ' mm')).padEnd(31), Object.entries(share).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '), '% ; gap', gap.map((v) => v.toFixed(1)).join(' and '), 'mm') }
  if (!rooms.length) console.log(bad ? 'FAIL' : 'all checks pass'); process.exitCode = bad ? 1 : 0
}
