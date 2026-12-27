// Organs and bones in poses and breaths: points of the organs in bone. The bones alone carry the organs here (no tissue solver).
// node scripts/layers/breath-poses.mjs [amounts]. Poses: body-poses.mjs. Record: docs/people-body/body-sdf.md, "Breathing".
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { breathField, breathe, organBend, organWays } from '../../src/engine/characters/breathing.js'
import { boneIndex } from '../../src/engine/characters/layer-rig.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const load = (f) => { const b = gunzipSync(readFileSync(f[0] === '/' ? f : new URL('../../public/characters/' + f, import.meta.url))), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), types = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Float32Array }, a = {}; for (const [k, [at, n, t]] of Object.entries(head.arrays)) a[k] = new types[t](raw, 8 + size + at, n); return { ...head, a } }
const bones = load('ana-body-bones.bin'), organs = load(process.env.ORGANS ?? 'ana-organs.bin'), field = breathField(bones.rest), { groups, band, bones: names } = organs.muscles, { corner, cell, bricks, share } = organs.a, id = names.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), carrier = Uint8Array.from(organs.a.bone, (b) => (b === 255 ? 16 : id[b]))
const air = { ways: organWays(field, organs.muscles, organs.a), bend: organBend(field, organs.muscles, organs.a) }, pose = poser(bones.rest, restOf(new URL('./ana-rest.json', import.meta.url)))
const solid = bones.bodies.map((q, i) => ({ ...q, map: bones.a['map' + i], bricks: bones.a['bricks' + i] })).filter((q) => q.name === 'pelvis' || q.name === 'chest' || /^[vd]:/.test(q.name))
const inBody = (q, p) => { const v = p.map((x, k) => (x - q.lo[k]) / q.h); if (v.some((x, k) => x < 0 || x >= 8 * q.size[k])) return q.band; const c = v.map((x) => Math.floor(x / 8)), n = q.map[c[0] + q.size[0] * (c[1] + q.size[1] * c[2])]; if (n < 2) return n ? -q.band : q.band; const f = v.map((x, k) => Math.round(x - 8 * c[k])); return (q.bricks[729 * (n - 2) + f[0] + 9 * (f[1] + 9 * f[2])] / 127) * q.band }
for (const [name, turn] of Object.entries({ rest: {}, ...POSES })) for (const b of (process.argv[2] ?? '0,1').split(',').map(Number)) {
  const M = pose(turn), n = corner.length / 3, X = new Float32Array(4 * n)
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const s = share[4 * i + k] / (share[4 * i] + share[4 * i + 1] + share[4 * i + 2] + share[4 * i + 3]), m = 12 * carrier[4 * i + k]; for (let r = 0; r < 3; r++) X[4 * i + r] += s * (M[m + 4 * r] * corner[3 * i] + M[m + 4 * r + 1] * corner[3 * i + 1] + M[m + 4 * r + 2] * corner[3 * i + 2] + M[m + 4 * r + 3]) }
  breathe(air, b, M, carrier, share, X); const row = []
  for (const g of groups) { if (g.name === 'brain') continue; let bad = 0, deep = 9, all = 0, who = ''
    for (let c = g.first; c < g.first + g.count; c++) for (let j = 0; j < 729; j += 2) { const d = bricks[729 * c + j]; if (d >= 0 || (d / 127) * band < -0.0035) continue; all++; const u = [j % 9, Math.floor(j / 9) % 9, Math.floor(j / 81)].map((v) => v / 8), p = [0, 0, 0]; for (let o = 0; o < 8; o++) { const w = (o & 1 ? u[0] : 1 - u[0]) * (o & 2 ? u[1] : 1 - u[1]) * (o & 4 ? u[2] : 1 - u[2]), i = 4 * cell[8 * c + o]; for (let r = 0; r < 3; r++) p[r] += w * X[i + r] }
      for (const s of solid) { const m = 12 * boneIndex(s.name, 0), v = [0, 1, 2].map((r) => p[r] - M[m + 4 * r + 3]); let q = [0, 1, 2].map((k) => M[m + k] * v[0] + M[m + 4 + k] * v[1] + M[m + 8 + k] * v[2]); if (b && s.name === 'chest') { const o = q; for (let k = 0; k < 2; k++) q = field.ribs(q).map((w, i) => o[i] - b * w) } const e = inBody(s, q); if (e < 0) bad++; if (e < deep) { deep = e; who = s.name } } }
    if (bad) row.push(`${g.name} ${((100 * bad) / all).toFixed(2)} % (${(1000 * deep).toFixed(1)} mm, ${who})`) }
  console.log(name.padEnd(26), 'breath', b, row.join('; ') || 'no point in bone')
}
