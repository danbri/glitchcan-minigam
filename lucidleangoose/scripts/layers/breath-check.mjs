// Breathing in numbers, rest pose: volume of each organ, organ points in bone, organs in each other, way of ribs, breast bone and dome.
// node scripts/layers/breath-check.mjs [amounts, for example 0,1,2.5]. Rule: src/engine/characters/breathing.js. Record: docs/people-body/body-sdf.md, "Breathing".
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { breathField, organMoves, organWays, BREATH } from '../../src/engine/characters/breathing.js'
const load = (f) => { const b = gunzipSync(readFileSync(f[0] === '/' ? f : new URL('../../public/characters/' + f, import.meta.url))), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), types = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Float32Array }, a = {}; for (const [k, [at, n, t]] of Object.entries(head.arrays)) a[k] = new types[t](raw, 8 + size + at, n); return { ...head, a } }
const bones = load('ana-body-bones.bin'), organs = load(process.env.ORGANS ?? 'ana-organs.bin'), field = breathField(bones.rest), { groups, band } = organs.muscles, { corner, cell, bricks } = organs.a, ways = organWays(field, organs.muscles, organs.a), moves = organMoves(field, organs.muscles, organs.a), mm = (v) => (1000 * v).toFixed(1)
// Signed distance to the bones, m; the chest moves with the breath (inverse of the movement in two rounds, as in the shader).
const solid = bones.bodies.map((q, i) => ({ ...q, map: bones.a['map' + i], bricks: bones.a['bricks' + i] })).filter((q) => q.name === 'pelvis' || q.name === 'chest' || /^[vd]:/.test(q.name))
const inBody = (q, p) => { const v = p.map((x, k) => (x - q.lo[k]) / q.h); if (v.some((x, k) => x < 0 || x >= 8 * q.size[k])) return q.band; const c = v.map((x) => Math.floor(x / 8)), id = q.map[c[0] + q.size[0] * (c[1] + q.size[1] * c[2])]; if (id < 2) return id ? -q.band : q.band; const f = v.map((x, k) => x - 8 * c[k]), i = f.map((x) => Math.min(7, Math.floor(x))), r = f.map((x, k) => x - i[k]); let s = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += o.reduce((w, b, j) => w * (b ? r[j] : 1 - r[j]), 1) * q.bricks[729 * (id - 2) + i[0] + o[0] + 9 * (i[1] + o[1] + 9 * (i[2] + o[2]))] } return (s / 127) * q.band }
const bone = (p, b) => { let q = p; for (let k = 0; k < 2 && b; k++) q = field.ribs(q).map((v, j) => p[j] - b * v); let low = 9, who = ''; for (const s of solid) { const d = inBody(s, s.name === 'chest' ? q : p); if (d < low) { low = d; who = s.name + (s.kind === 'cartilage' ? ' cartilage' : '') } } return [low, who] }
// Way of one place: mean over the points of the lattice near it.
console.log('one quiet breath, mm [forward, up, to her right]'); const show = (n, p, f = field.ribs) => console.log('  ' + n.padEnd(34), f(p).map((v) => mm(v)).join('  '))
show('breast bone, top', [0.036, 1.42, 0]); show('breast bone, middle', [0.07, 1.36, 0]); show('breast bone, lower end', [0.085, 1.3, 0]); show('rib 7, side', [0, 1.27, 0.118]); show('rib 10, side', [0, 1.21, 0.112]); show('rib at the back', [-0.08, 1.3, 0.05]); show('dome of the diaphragm', [0, 1.3, 0.05], field.belly); show('wall of the belly, navel height', [0.09, 1.08, 0], field.belly)
// Whole cells inside an organ are not in the file (they have no surface): their places, by filling the lattice from outside.
const side = 8 * organs.muscles.h, inner = groups.map((g) => {
  if (g.name === 'brain') return []; const at = (c) => [0, 1, 2].map((q) => corner[3 * cell[8 * c] + q]), o = at(g.first), key = (v) => v.join(), have = new Set(), lo = [99, 99, 99], hi = [-99, -99, -99]
  for (let c = g.first; c < g.first + g.count; c++) { const v = at(c).map((x, q) => Math.round((x - o[q]) / side)); have.add(key(v)); v.forEach((x, q) => { lo[q] = Math.min(lo[q], x - 1); hi[q] = Math.max(hi[q], x + 1) }) }
  const out = new Set([key(lo)]), todo = [lo]; while (todo.length) { const v = todo.pop(); for (let q = 0; q < 3; q++) for (const s of [-1, 1]) { const w = [...v]; w[q] += s; if (w[q] < lo[q] || w[q] > hi[q] || have.has(key(w)) || out.has(key(w))) continue; out.add(key(w)); todo.push(w) } }
  const list = []; for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) if (!have.has(key([x, y, z])) && !out.has(key([x, y, z]))) list.push([x, y, z].map((v, q) => o[q] + v * side)); return list
})
const spread = (way, p, b) => { const e = 0.004, J = [0, 1, 2].map((q) => { const f = [...p], g = [...p]; f[q] += e; g[q] -= e; const u = way(f), v = way(g); return [0, 1, 2].map((k) => (k === q ? 1 : 0) + (b * (u[k] - v[k])) / (2 * e)) }); return J[0][0] * (J[1][1] * J[2][2] - J[1][2] * J[2][1]) - J[0][1] * (J[1][0] * J[2][2] - J[1][2] * J[2][0]) + J[0][2] * (J[1][0] * J[2][1] - J[1][1] * J[2][0]) }
let still = null
for (const b of (process.argv[2] ?? '0,0.5,1,2.5').split(',').map(Number)) {
  const X = new Float64Array(corner.length); for (let i = 0; i < X.length; i++) X[i] = corner[i] + b * ways[i]
  const row = [], cloud = new Map()
  for (const g of groups) {
    if (g.name === 'brain') continue; let ml = 0, least = 9, touch = 0, deep = 9, where = ''
    for (let c = g.first; c < g.first + g.count; c++) {
      const P = Array.from({ length: 8 }, (_, k) => [0, 1, 2].map((q) => X[3 * cell[8 * c + k] + q]))
      for (let k = 0; k < 8; k++) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const u = [(i + 0.5) / 8, (j + 0.5) / 8, (k + 0.5) / 8]; let d = 0; for (let o = 0; o < 8; o++) d += bricks[729 * c + i + (o & 1) + 9 * (j + ((o >> 1) & 1) + 9 * (k + (o >> 2)))] / 8; if (d >= 0) continue
        const w = Array.from({ length: 8 }, (_, o) => (o & 1 ? u[0] : 1 - u[0]) * (o & 2 ? u[1] : 1 - u[1]) * (o & 4 ? u[2] : 1 - u[2])), e = [0, 1, 2].map((a) => { const bit = 1 << a, s = [0, 0, 0]; for (let o = 0; o < 8; o++) if (o & bit) { const f = [0, 1, 2].reduce((m, q) => (q === a ? m : m * (o & (1 << q) ? u[q] : 1 - u[q])), 1); for (let q = 0; q < 3; q++) s[q] += f * (P[o][q] - P[o ^ bit][q]) } return s })
        const J = e[0][0] * (e[1][1] * e[2][2] - e[1][2] * e[2][1]) - e[0][1] * (e[1][0] * e[2][2] - e[1][2] * e[2][0]) + e[0][2] * (e[1][0] * e[2][1] - e[1][1] * e[2][0]); ml += (J / 512) * 1e6; least = Math.min(least, J)
        const p = [0, 1, 2].map((q) => w.reduce((s, v, o) => s + v * P[o][q], 0)), key = p.map((v) => Math.floor(v / 0.003)).join(); (cloud.get(key) ?? cloud.set(key, new Set()).get(key)).add(g.name)
        if ((d / 127) * band > -0.0035) { const [s, who] = bone(p, b); if (s < 0) touch++; if (s < deep) { deep = s; where = who } }
      }
    }
    const n = groups.indexOf(g); for (const p of inner[n]) for (let k = 0; k < 8; k++) ml += (spread(moves[n], p.map((v, q) => v + side * (0.25 + 0.5 * ((k >> q) & 1))), b) * side ** 3 * 1e6) / 8
    row.push([g.name, ml, touch, deep, where, least])
  }
  const both = new Map(); for (const s of cloud.values()) if (s.size > 1) { const k = [...s].sort().join(' + '); both.set(k, (both.get(k) ?? 0) + 0.027) }
  still ??= row; console.log(`\nbreath ${b}: organ, ml, change %, points in bone, nearest bone mm, smallest cell (1 = at rest)`); row.forEach((r, i) => console.log('  ' + r[0].padEnd(11), r[1].toFixed(1).padStart(7), ((100 * r[1]) / still[i][1] - 100).toFixed(2).padStart(7), String(r[2]).padStart(5), mm(r[3]).padStart(6), r[4].padEnd(16), (r[5] / 0.024 ** 3).toFixed(2)))
  console.log('  air in', (row.find((r) => r[0] === 'lungs')[1] - still.find((r) => r[0] === 'lungs')[1]).toFixed(0), 'ml (goal', 1000 * BREATH.LITRES * b + ')'); console.log('  cells of 3 mm with two organs, ml:', [...both].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, v]) => k + ' ' + v.toFixed(1)).join('; '))
}
