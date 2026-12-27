// The orchard outfit as the page draws it in the poses of the app, on the processor: node scripts/garments/outfit/posed.mjs <work folder> <start of the names of the new files> pose-rest,pick0,... [outfit file]
// It does the same as worn() in skin.js, with the functions of outfit.js. The poses are the files way-<name>-0.json of ways.mjs and pick-ways.mjs. Writes places (mm), normals, parts and triangles, for fewer.mjs and for checks.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { root } from '../figure-node.mjs'
const { EDGE, drives, limbs, open, outward, overBoot, pressed, pulled, shapes } = await import(new URL('src/engine/ana/outfit.js', root)), { PART } = await import(new URL('src/engine/ana/outfit-wgsl.js', root))
const [, , folder, to, names, file = new URL('public/characters/ana-orchard.bin', root)] = process.argv, u = gunzipSync(readFileSync(file)), a = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), stored = shapes(a)
const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l) }
const by = (A, v, w = 1) => [0, 1, 2].map((c) => A[4 * c] * v[0] + A[4 * c + 1] * v[1] + A[4 * c + 2] * v[2] + w * A[4 * c + 3])
/** The stored shapes of the point i for one driver d; o: 0 places, 6 normals. */
const fold = (d, i, o) => {
  const v = [0, 0, 0], add = (w, k) => { for (let c = 0; c < 3; c++) v[c] += w * Math.max(-1, stored[48 * i + 4 * (o + k) + c] / 127) }
  if (d[2] > 0) { const n = Math.min(5, Math.floor(d[1])), q = d[1] - n; if (n > 0) add((1 - q) * d[2], n - 1); if (n < 5 && q > 0) add(q * d[2], n) } if (d[3] > 0) add(d[3], 5); return v
}
for (const name of names.split(',')) {
  const M = JSON.parse(readFileSync(`${folder}/way-${name}-0.json`)).M, D = drives(M), P = (k) => Array.from(D.slice(4 * k, 4 * k + 4)), arms = [[P(0)[0], P(4)[0], P(4)[3]], [P(1)[0], P(5)[0], P(5)[3]]], both = limbs(M), chest = M.slice(12, 24), pos = [], nor = []
  for (let i = 0; i < a.n; i++) {
    const p = [...a.pos.subarray(3 * i, 3 * i + 3)], up = a.lift[i], part = a.part[i], kind = up < -0.99 ? 4 : part >= PART.denim || p[1] < EDGE ? 2 : 0, t = ease(-0.06, 0.06, p[2]), more = part === PART.inner ? 0.003 : 0
    const at = (o) => { const x = fold(P(kind), i, o), y = fold(P(kind + 1), i, o); return x.map((v, c) => y[c] * (1 - t) + v * t) }, far = kind === 0 ? 0.12 : kind === 2 && part < PART.denim ? 0.18 : 0.09
    const d = at(0).map((v) => v * far).map((v, c, e) => (part === PART.denim && c !== 1 ? v * overBoot(p, e) : v)), dn = at(6).map((v) => 2 * v), q = pulled(p, up, arms, null, more), n = pulled(p, up, arms, [...a.nor.subarray(3 * i, 3 * i + 3)])
    const A = Array(12).fill(0); let sum = 0; for (let b = 0; b < 6; b++) { const w = a.wt[6 * i + b]; sum += w; for (let c = 0; c < 12; c++) A[c] += w * M[12 * a.bone[6 * i + b] + c] } for (let c = 0; c < 12; c++) A[c] /= sum
    let o = kind ? by(A, q.map((v, c) => v + d[c])) : by(A, q).map((v, c) => v + by(chest, d, 0)[c]), m = unit(by(A, kind ? n.map((v, c) => v + dn[c]) : n, 0)); if (!kind) m = unit(by(chest, dn, 0).map((v, c) => v + m[c]))
    if (part < PART.denim) { const [step, lean, share] = pressed(o, p, both, [-M[14], -M[18], -M[22]], a.room[i] / 1000, by(A, outward(p), 0), up, more); o = o.map((v, c) => v + step[c]); if (share > 0) { const l = unit(lean); m = unit(m.map((v, c) => v * (1 - share) + l[c] * share)) } }
    pos.push(...o.map((v) => v * 1000)); nor.push(...m)
  }
  writeFileSync(`${to}${name}.json`, JSON.stringify({ pos, nor, part: Array.from(a.part), index: Array.from(a.index) }))
}
