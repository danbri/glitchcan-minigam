// Fewer points and triangles for the orchard outfit where the cloth is smooth: node scripts/garments/outfit/fewer.mjs <outfit.json> [out.json] [LIMIT=1] [POSES=<start of the names of files of posed.mjs>], after finish.py and before file.mjs.
// A point goes only when the larger triangles give it back from its neighbours within the limits, at its place in the flat pattern: place at rest and in the poses, all stored fold shapes, bone weights, slide, normal, shade and the distances to seams and edges.
// Points of seams, edges, buttons, loops and boots stay. Why: the garments skill, "Time of the cloth".
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
const files = process.argv.slice(2).filter((s) => !s.includes('=')), opt = Object.fromEntries(process.argv.slice(2).filter((s) => s.includes('=')).map((s) => s.split('='))), LIMIT = +(opt.LIMIT ?? 1)
const o = JSON.parse(readFileSync(files[0])), { n, uv, part, index } = o, LONGEST = 45 // mm, longest new edge in the pattern
const of = o.shape.length / n, bones = 1 + Math.max(...o.bone), used = [...new Set(o.bone)].sort((a, b) => a - b), column = new Map(used.map((b, k) => [b, k]))
const posed = opt.POSES ? readdirSync(dirname(opt.POSES)).filter((f) => f.startsWith(basename(opt.POSES)) && f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dirname(opt.POSES), f))).pos).filter((p) => p.length === 3 * n) : []
// one row for each point: every number divided by its limit
const W = 3 + of + used.length + 1 + 1 + 3 + 1 + 2 + 3 * posed.length, F = new Float32Array(n * W), near = (v, at) => Math.min(v, at)
for (let i = 0; i < n; i++) {
  let c = W * i; for (let k = 0; k < 3; k++) F[c++] = o.pos[3 * i + k] / 0.7
  for (let k = 0; k < of; k++) F[c++] = o.shape[of * i + k] / 1.6
  for (let k = 0; k < 6; k++) F[c + column.get(o.bone[6 * i + k])] += o.wt[6 * i + k] / 0.02
  c += used.length; F[c++] = o.lift[i] / 0.02; F[c++] = o.room[i] / 1.5; for (let k = 0; k < 3; k++) F[c++] = o.nor[3 * i + k] / 0.12
  F[c++] = o.shade[i] / 0.05; F[c++] = near(o.d[i], 16) / 0.6; F[c++] = near(o.free[i], 20) / 0.6
  for (const p of posed) for (let k = 0; k < 3; k++) F[c++] = p[3 * i + k] / 2.5
}
const tri = []; for (let t = 0; t < index.length; t += 3) tri.push([index[t], index[t + 1], index[t + 2]])
const ring = Array.from({ length: n }, () => new Set()), dead = new Uint8Array(tri.length), gone = new Uint8Array(n), held = tri.map(() => []), U = (i) => uv[2 * i], V = (i) => uv[2 * i + 1], area = (i, j, k) => (U(j) - U(i)) * (V(k) - V(i)) - (U(k) - U(i)) * (V(j) - V(i))
tri.forEach((t, k) => t.forEach((i) => ring[i].add(k)))
const soft = (p) => p === 7 || p === 8 || p === 10
/** What goes wrong at the point q (its row of numbers) in the triangle a b c of the pattern; above 1 is too much. */
const wrong = (q, a, b, c) => { const A = area(a, b, c), v = area(q, b, c) / A, w = area(a, q, c) / A, u = 1 - v - w; let m = 0; for (let k = 0; k < W; k++) { const e = Math.abs(v * F[W * a + k] + w * F[W * b + k] + u * F[W * c + k] - F[W * q + k]); if (e > m) { m = e; if (m > LIMIT) return m } } return m }
const inside = (q, a, b, c) => { const A = area(a, b, c), v = area(q, b, c) / A, w = area(a, q, c) / A; return v >= -1e-6 && w >= -1e-6 && 1 - v - w >= -1e-6 }
/** The best neighbour that the point i can go to. -> [cost, neighbour, new triangles with the points that they hold] or null */
function best(i) {
  if (!soft(part[i])) return null; const mine = [...ring[i]]; if (mine.length < 3 || mine.length > 14) return null
  const sides = new Map(); let sign = 0; for (const k of mine) { const [a, b, c] = tri[k], A = area(a, b, c); if (Math.abs(A) < 0.5 || (sign && Math.sign(A) !== sign)) return null; sign = Math.sign(A); for (const j of tri[k]) if (j !== i) { if (part[j] !== part[i]) return null; sides.set(j, (sides.get(j) ?? 0) + 1) } }
  if ([...sides.values()].some((v) => v !== 2)) return null // on an edge or a seam
  const lost = [i, ...mine.flatMap((k) => held[k])]; let found = null
  for (const j of sides.keys()) {
    const next = []; let ok = true
    for (const k of mine) { const t = tri[k]; if (t.includes(j)) continue; const [a, b, c] = t.map((q) => (q === i ? j : q)), A = area(a, b, c) * sign, l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(U(p) - U(q), V(p) - V(q))), long = Math.max(...l); if (A < 1 || long > LONGEST || A / long < 0.22 * long * 0.5) { ok = false; break } next.push([k, [a, b, c], []]) }
    if (!ok || next.length !== mine.length - 2) continue; let cost = 0
    for (const q of lost) { const at = next.find(([, t]) => inside(q, ...t)); if (!at) { ok = false; break } cost = Math.max(cost, wrong(q, ...at[1])); if (cost > LIMIT || (found && cost >= found[0])) { ok = false; break } at[2].push(q) }
    if (ok) found = [cost, j, next]
  }
  return found
}
let left = 0; const list = new Map(); for (let i = 0; i < n; i++) { const b = best(i); if (b) list.set(i, b[0]) }
for (let round = 0; list.size && round < 60; round++) {
  const order = [...list].sort((a, b) => a[1] - b[1]), touched = new Set(), again = new Set()
  for (const [i] of order) {
    if (gone[i]) { list.delete(i); continue } if (touched.has(i)) { again.add(i); continue }
    const b = best(i); if (!b) { list.delete(i); continue }
    const [, j, next] = b, mine = [...ring[i]], rim = new Set(mine.flatMap((k) => tri[k])); for (const k of mine) { for (const q of tri[k]) ring[q].delete(k); if (!next.some((x) => x[0] === k)) dead[k] = 1 }
    for (const [k, t, keeps] of next) { tri[k] = t; held[k] = keeps; for (const q of t) ring[q].add(k) } gone[i] = 1; left++; list.delete(i); for (const q of rim) { touched.add(q); if (q !== i) again.add(q) }
  }
  for (const i of again) { if (gone[i]) continue; const b = best(i); if (b) list.set(i, b[0]); else list.delete(i) }
}
const to = new Int32Array(n).fill(-1); let m = 0; for (let i = 0; i < n; i++) if (!gone[i]) to[i] = m++
const out = { ...o, n: m }; for (const [k, v] of Object.entries(o)) if (Array.isArray(v) && v.length >= n && v.length % n === 0 && k !== 'index' && k !== 'garment') { const w = v.length / n; out[k] = v.filter((_, q) => !gone[Math.floor(q / w)]) }
out.index = []; out.garment = []; tri.forEach((t, k) => { if (!dead[k]) { out.index.push(...t.map((i) => to[i])); out.garment.push(o.garment[k]) } })
writeFileSync(files[1] ?? files[0], JSON.stringify(out)); const count = (g, l) => l.filter((x) => x === g).length
console.log(`poses ${posed.length}, points ${n} -> ${m}, triangles ${tri.length} -> ${out.garment.length}: shirt ${count(0, o.garment)} -> ${count(0, out.garment)}, jeans ${count(1, o.garment)} -> ${count(1, out.garment)}, boots ${count(2, out.garment)}`)
