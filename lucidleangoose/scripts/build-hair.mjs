// Collision shapes for the hair of the twelve persons: signed distance (mm / 4, one byte) round the head and round neck, shoulders and clothes, rest pose.
// Run from lucidleangoose: nice node scripts/build-hair.mjs [name ...]. Output: docs/studies/faces/<name>.hair.bin. Method: docs/people-body/hair.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { NB, shape } from '../docs/studies/rummage/figure.js'
import { EVERYONE as PEOPLE } from '../docs/studies/rummage/people.js'
import { closeShirt, isHead, neckOf } from '../docs/studies/faces/shirt.js'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { STYLES, heal } from '../docs/studies/faces/hair.js'
import { dressSource } from './heath-wardrobe.mjs'
const dir = new URL('../docs/studies/faces/', import.meta.url), load = f => { const b = readFileSync(new URL(f, dir)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const w = (await WebAssembly.instantiate(readFileSync(new URL('../rummage/ana.wasm', dir)), {})).instance.exports, common = load('face.bin'), only = process.argv.slice(2)
const FAR = .0318

/** Distance from point p to triangle abc, and the side of the triangle (sign of the normal). */
function near(p, a, b, c) {
  const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap); let v, q
  const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp), cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4
  if (d1 <= 0 && d2 <= 0) [v, q] = [0, 0]; else if (d3 >= 0 && d4 <= d3) [v, q] = [1, 0]; else if (vc <= 0 && d1 >= 0 && d3 <= 0) [v, q] = [d1 / (d1 - d3), 0]; else if (d6 >= 0 && d5 <= d6) [v, q] = [0, 1]
  else if (vb <= 0 && d2 >= 0 && d6 <= 0) [v, q] = [0, d2 / (d2 - d6)]; else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const k = (d4 - d3) / (d4 - d3 + d5 - d6); [v, q] = [1 - k, k] } else { const k = 1 / (va + vb + vc); [v, q] = [vb * k, vc * k] }
  const e = [0, 1, 2].map(k => p[k] - a[k] - ab[k] * v - ac[k] * q), n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]; return [Math.sqrt(d(e, e)), d(e, n)]
}
function field(pos, tri, lo, hi, h) {
  const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), N = n[0] * n[1] * n[2], D = new Float32Array(N).fill(FAR), S = new Float32Array(N), id = (i, j, k) => i + n[0] * (j + n[1] * k)
  for (let t = 0; t < tri.length; t += 3) { const q = [0, 1, 2].map(k => pos.subarray(3 * tri[t + k], 3 * tri[t + k] + 3)), a = [], b = []; let out = false
    for (let k = 0; k < 3; k++) { a[k] = Math.max(0, Math.ceil((Math.min(q[0][k], q[1][k], q[2][k]) - FAR - lo[k]) / h)); b[k] = Math.min(n[k] - 1, Math.floor((Math.max(q[0][k], q[1][k], q[2][k]) + FAR - lo[k]) / h)); if (a[k] > b[k]) out = true } if (out) continue
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const [d, side] = near([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h], ...q), i = id(x, y, z); if (d < D[i] - 1e-6) { D[i] = d; S[i] = side } } }
  // Outside: all that the top of the box reaches without going through a surface.
  const open = new Uint8Array(N), stack = []; for (let z = 0; z < n[2]; z++) for (let x = 0; x < n[0]; x++) stack.push([x, n[1] - 1, z]); for (const [x, y, z] of stack) open[id(x, y, z)] = 1
  while (stack.length) { const [x, y, z] = stack.pop(); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const i = x + a, j = y + b, k = z + c; if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) continue; const q = id(i, j, k); if (open[q] || D[q] < h * .62) continue; open[q] = 1; stack.push([i, j, k]) } }
  const v = new Int8Array(N); for (let i = 0; i < N; i++) { const s = D[i] < h * .62 ? (S[i] >= 0 ? 1 : -1) : open[i] ? 1 : -1; v[i] = Math.max(-127, Math.min(127, Math.round(s * D[i] * 4000))) } return { lo: lo.map(q => +q.toFixed(5)), h, n, v }
}
for (const [i, who] of PEOPLE.entries()) {
  const name = who.name.toLowerCase(); if (only.length && !only.includes(name)) continue
  const p = load(name + '.bin'), f = new Face(common, p), s = p.size, m = (heal(f), p.move), at = (X, Y, Z) => [m[0] + s * Z, m[1] + s * Y, m[2] - s * X], out = {}, a = common.a, fold = v => v < f.n ? v : a.dup[v - f.n], tri = a.tri.map(fold)
  out.head = field(f.rest, tri, [m[0] - .108, m[1] - .135, m[2] - .112], [m[0] + .150, m[1] + .170, m[2] + .112], .008)
  if (STYLES[who.name].long) {
    const file = readFileSync(new URL(`../picture-house/heath-human-${who.form}.bin`, dir)), data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), d = new DataView(data), n = d.getUint32(4, true), c = d.getUint32(8, true)
    let bytes = new Uint8Array(data, 16, n * 24), indices = new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + c * 4)); if (who.look) ({ bytes, indices } = dressSource(data, who.form, who.look, name))
    w.bin_who(i); const rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))), b = shape({ ...who, hair: who.hair ?? [1, 1, 1, 1] }, rest, bytes, indices, { start: Infinity }), neck = 1.383 + who.shape[0] * .001 + .082 + .012, list = []
    if (who.form === 'F' && !who.look) { const y0 = f.eyes[0].at[1] - .27, seen = [], hairy = i => b.uv[2 * i] < .43 && b.uv[2 * i + 1] > .71875 && b.pos[3 * i + 1] > y0; for (const [l, t] of b.lists) for (let j = 0; j < t.length; j += 3) { const q = [t[j], t[j + 1], t[j + 2]]; if (!q.every(i => isHead(b, who, l % 8, i)) && !(l % 8 === 0 && q.every(hairy))) seen.push(...q) } const { neck, ax } = neckOf(f), made = closeShirt(b, seen, neck, ax); if (made) { Object.assign(b, made.arrays); list.push(...made.tri); console.log('new cloth', made.tri.length / 3) } }
    for (const [l, t] of b.lists) if (l < 8) for (let j = 0; j < t.length; j += 3) if ([0, 1, 2].every(k => b.pos[3 * t[j + k] + 1] < neck)) list.push(t[j], t[j + 1], t[j + 2])
    const low = []; for (let j = 0; j < tri.length; j += 3) if ([0, 1, 2].every(k => f.rest[3 * tri[j + k] + 1] < m[1] - .07 && !a.part[tri[j + k]])) low.push(tri[j] + b.n, tri[j + 1] + b.n, tri[j + 2] + b.n)
    const pos = new Float32Array(3 * (b.n + f.n)); pos.set(b.pos); pos.set(f.rest, 3 * b.n); out.chest = field(pos, Uint32Array.from([...list, ...low]), [-.17, m[1] - .42, -.23], [.17, m[1] - .08, .23], .012)
  }
  const arrays = {}, parts = []; let o = 0; for (const [k, g] of Object.entries(out)) { arrays[k] = { t: 'i1', at: o, n: g.v.length }; parts.push(Buffer.from(g.v.buffer)); o += g.v.length }
  let head = JSON.stringify({ ...Object.fromEntries(Object.entries(out).map(([k, { lo, h, n }]) => [k, { lo, h, n }])), a: arrays }); while ((head.length + 8) % 4) head += ' '
  const start = Buffer.alloc(8); start.write('LGF1'); start.writeUInt32LE(head.length, 4); const all = Buffer.concat([start, Buffer.from(head), ...parts]); writeFileSync(new URL(name + '.hair.bin', dir), all); console.log(name, all.length, 'bytes', Object.entries(out).map(([k, g]) => k + ' ' + g.n.join('x')).join(', '))
}
